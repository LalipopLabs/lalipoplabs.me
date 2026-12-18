import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { lollipopState } from '../lib/lollipopState';

interface GlassShellProps {
  geometry: THREE.BufferGeometry;
}

const MONO_CHROME = new THREE.Color('#f4f4f5');
const TABCRATE_ICE = new THREE.Color('#82b4ff');
const PRISM_COLOR = new THREE.Color();
const WORK_COLOR = new THREE.Color();

export function GlassShell({ geometry }: GlassShellProps) {
  const meshRef = useRef<THREE.Mesh | null>(null);
  const matRef = useRef<THREE.MeshPhysicalMaterial | null>(null);
  const elapsedRef = useRef(0);

  const material = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#09090b',
        metalness: 0.24,
        roughness: 0.045,
        ior: 1.62,
        reflectivity: 1.0,
        iridescence: 0.08,
        iridescenceIOR: 1.42,
        iridescenceThicknessMinimum: 180,
        iridescenceThicknessMaximum: 520,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
        specularIntensity: 1.0,
        specularColor: new THREE.Color('#f4f4f5'),
        sheen: 0.55,
        sheenRoughness: 0.22,
        sheenColor: new THREE.Color('#e4e4e7'),
        envMapIntensity: 4.1,
        flatShading: true,
        side: THREE.FrontSide,
        transparent: true,
        depthWrite: true,
        opacity: 0.84,
      }),
    [],
  );

  useEffect(() => {
    matRef.current = material;
    return () => {
      material.dispose();
    };
  }, [material]);

  useFrame((_, rawDelta) => {
    const mat = matRef.current;
    const mesh = meshRef.current;
    if (!mat || !mesh) return;

    const fade = THREE.MathUtils.clamp(
      lollipopState.glassOpacity * lollipopState.introOpacity,
      0,
      1,
    );

    const visible = fade > 0.008;
    mesh.visible = visible;
    mat.visible = visible;
    if (!visible) return;

    elapsedRef.current += Math.min(rawDelta, 0.05);
    mat.opacity = 0.84 * fade;

    // Occlude back-facing wireframe edges while the obsidian shell is solid (Beats 00-01B),
    // then release depthWrite so Beat 02's hollow geodesic X-ray cage reveals cleanly.
    mat.depthWrite = lollipopState.glassOpacity > 0.25;

    // Pure monochrome in Beat 00/02 -> restrained iridescence in Beat 01A -> spectral prism in Beat 01B
    const prism = THREE.MathUtils.clamp(lollipopState.prismMix, 0, 1);
    const blue = THREE.MathUtils.clamp(lollipopState.blueMix, 0, 1);
    mat.iridescence = 0.04 + blue * 0.22 + prism * 0.96;

    const drift = prism * Math.sin(elapsedRef.current * 0.7) * 90;
    mat.iridescenceThicknessMinimum = 180 + drift;
    mat.iridescenceThicknessMaximum = 500 + drift;

    const hue = (elapsedRef.current * 0.09) % 1;
    PRISM_COLOR.setHSL(hue, 0.42, 0.78);

    WORK_COLOR.copy(MONO_CHROME)
      .lerp(TABCRATE_ICE, blue)
      .lerp(PRISM_COLOR, prism * 0.85);

    mat.specularColor.copy(WORK_COLOR);
    mat.sheenColor.copy(WORK_COLOR);
  });

  return <mesh ref={meshRef} geometry={geometry} material={material} renderOrder={1} />;
}
