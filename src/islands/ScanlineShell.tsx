import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  FrontSide,
  MathUtils,
  ShaderMaterial,
  type BufferGeometry,
  type Mesh,
} from 'three';
import { lollipopState } from '../lib/lollipopState';

interface ScanlineShellProps {
  geometry: BufferGeometry;
}

const VERTEX_SHADER = /* glsl */ `
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;

  void main() {
    vLocalPos = position;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    vNormalView = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  uniform float uBlueMix;
  uniform float uPrismMix;
  uniform float uScanProgress;

  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;

  void main() {
    vec3 normal = normalize(vNormalView);
    vec3 viewDir = normalize(vViewPos);
    float fresnel = pow(1.0 - abs(dot(normal, viewDir)), 2.4);

    float lines = 0.5 + 0.5 * sin(vLocalPos.y * 54.0 - uTime * 1.4);
    float scanLine = smoothstep(0.55, 0.98, lines);

    float bandCenter = mix(-1.75, 1.75, fract(uScanProgress));
    float band = exp(-pow((vLocalPos.y - bandCenter) * 4.2, 2.0));

    // Pure silver-white monochrome base
    vec3 mono = vec3(0.92, 0.92, 0.94);
    // TabCrate ice blue (#82B4FF)
    vec3 ice = vec3(0.51, 0.706, 1.0);
    // Restrained pearlescent RGB prism
    float phase = vLocalPos.y * 0.22 + uTime * 0.14;
    vec3 prism = 0.76 + 0.22 * cos(6.28318 * (phase + vec3(0.0, 0.33, 0.67)));

    vec3 tint = mix(mono, ice, uBlueMix);
    tint = mix(tint, prism, uPrismMix * 0.85);

    float alpha = (fresnel * (0.55 + 0.45 * scanLine) + band * (0.3 + 0.48 * fresnel)) * uOpacity;
    if (alpha < 0.004) discard;

    gl_FragColor = vec4(tint, clamp(alpha, 0.0, 0.95));
  }
`;

export function ScanlineShell({ geometry }: ScanlineShellProps) {
  const meshRef = useRef<Mesh | null>(null);
  const elapsedRef = useRef(0);

  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        uniforms: {
          uTime: { value: 0 },
          uOpacity: { value: 0.2 },
          uBlueMix: { value: 0 },
          uPrismMix: { value: 0 },
          uScanProgress: { value: 0.25 },
        },
        transparent: true,
        depthTest: true,
        depthWrite: false,
        blending: AdditiveBlending,
        side: FrontSide,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      material.dispose();
    };
  }, [material]);

  useFrame((_, rawDelta) => {
    const mesh = meshRef.current;
    const opacity = MathUtils.clamp(
      lollipopState.scanlineOpacity * lollipopState.introOpacity,
      0,
      1,
    );
    const visible = opacity > 0.008;
    if (mesh) mesh.visible = visible;
    if (!visible) return;

    elapsedRef.current += Math.min(rawDelta, 0.05);
    material.uniforms.uTime.value = elapsedRef.current;
    material.uniforms.uOpacity.value = opacity;
    material.uniforms.uBlueMix.value = lollipopState.blueMix;
    material.uniforms.uPrismMix.value = lollipopState.prismMix;
    material.uniforms.uScanProgress.value = lollipopState.scanlineProgress;
  });

  return (
    <mesh
      ref={meshRef}
      geometry={geometry}
      material={material}
      scale={[1.005, 1.005, 1.005]}
      renderOrder={3}
    />
  );
}
