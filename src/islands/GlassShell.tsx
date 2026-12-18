import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { lollipopState } from '../lib/lollipopState';

interface GlassShellProps {
  geometry: THREE.BufferGeometry;
}

const NEUTRAL_SHEEN = new THREE.Color('#dcebff');
const TABCRATE_SHEEN = new THREE.Color('#82b4ff');
const WORK_COLOR = new THREE.Color();

export function GlassShell({ geometry }: GlassShellProps) {
  const meshRef = useRef<THREE.Mesh | null>(null);
  const matRef = useRef<THREE.MeshPhysicalMaterial | null>(null);

  const material = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#0c101b',
        metalness: 0.24,
        roughness: 0.045,
        ior: 1.62,
        reflectivity: 1.0,
        iridescence: 1.0,
        iridescenceIOR: 1.42,
        iridescenceThicknessMinimum: 160,
        iridescenceThicknessMaximum: 560,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
        specularIntensity: 1.0,
        specularColor: new THREE.Color('#dcebff'),
        sheen: 0.6,
        sheenRoughness: 0.2,
        sheenColor: new THREE.Color('#dcebff'),
        envMapIntensity: 3.6,
        flatShading: true,
        transparent: true,
        depthWrite: false,
        opacity: 0.64,
      }),
    [],
  );

  useEffect(() => {
    matRef.current = material;
    return () => {
      material.dispose();
    };
  }, [material]);

  useFrame(() => {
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

    mat.opacity = 0.64 * fade;

    WORK_COLOR.lerpColors(NEUTRAL_SHEEN, TABCRATE_SHEEN, lollipopState.accentMix);
    mat.specularColor.copy(WORK_COLOR);
    mat.sheenColor.copy(WORK_COLOR);
  });

  return <mesh ref={meshRef} geometry={geometry} material={material} renderOrder={2} />;
}
