import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
  Color,
  FrontSide,
  MathUtils,
  MeshPhysicalMaterial,
  type BufferGeometry,
  type Mesh,
} from 'three';
import { lollipopState } from '../lib/lollipopState';

interface GlassShellProps {
  geometry: BufferGeometry;
}

const MONO_CHROME = new Color('#f4f4f5');
const MONO_SHEEN = new Color('#f7d6e6');
const PRODUCT_ACCENT = new Color('#82b4ff');
const PRISM_COLOR = new Color();
const WORK_COLOR = new Color();

export function GlassShell({ geometry }: GlassShellProps) {
  const meshRef = useRef<Mesh | null>(null);
  const matRef = useRef<MeshPhysicalMaterial | null>(null);
  const elapsedRef = useRef(0);
  const lastAccentHexRef = useRef('#82B4FF');

  const material = useMemo(
    () =>
      new MeshPhysicalMaterial({
        color: '#070709',
        metalness: 0.28,
        roughness: 0.042,
        ior: 1.62,
        reflectivity: 1.0,
        iridescence: 0.1,
        iridescenceIOR: 1.42,
        iridescenceThicknessMinimum: 180,
        iridescenceThicknessMaximum: 520,
        clearcoat: 1.0,
        clearcoatRoughness: 0.028,
        specularIntensity: 1.0,
        specularColor: new Color('#fafafa'),
        sheen: 0.62,
        sheenRoughness: 0.24,
        sheenColor: new Color('#f7d6e6'),
        envMapIntensity: 4.35,
        flatShading: true,
        side: FrontSide,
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

    const fade = MathUtils.clamp(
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

    // Pure monochrome + rose sheen in Beat 00/02 -> product accent in Beat 01 -> spectral prism if enabled
    const prism = MathUtils.clamp(lollipopState.prismMix, 0, 1);
    const accent = MathUtils.clamp(lollipopState.accentMix, 0, 1);
    if (lollipopState.accentHex !== lastAccentHexRef.current) {
      lastAccentHexRef.current = lollipopState.accentHex;
      PRODUCT_ACCENT.set(lollipopState.accentHex || '#82B4FF');
    }
    mat.iridescence = 0.04 + accent * 0.22 + prism * 0.96;

    const drift = prism * Math.sin(elapsedRef.current * 0.7) * 90;
    mat.iridescenceThicknessMinimum = 180 + drift;
    mat.iridescenceThicknessMaximum = 500 + drift;

    const hue = (elapsedRef.current * 0.09) % 1;
    PRISM_COLOR.setHSL(hue, 0.42, 0.78);

    WORK_COLOR.copy(MONO_CHROME)
      .lerp(PRODUCT_ACCENT, accent)
      .lerp(PRISM_COLOR, prism * 0.85);

    mat.specularColor.copy(WORK_COLOR);

    WORK_COLOR.copy(MONO_SHEEN)
      .lerp(PRODUCT_ACCENT, accent)
      .lerp(PRISM_COLOR, prism * 0.85);
    mat.sheenColor.copy(WORK_COLOR);
  });

  return <mesh ref={meshRef} geometry={geometry} material={material} renderOrder={1} />;
}
