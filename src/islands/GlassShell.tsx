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
  const matRef = useRef<THREE.MeshPhysicalMaterial | null>(null);

  const material = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#08090e',
        metalness: 0.14,
        roughness: 0.06,
        ior: 1.54,
        reflectivity: 0.96,
        iridescence: 1,
        iridescenceIOR: 1.48,
        iridescenceThicknessMinimum: 140,
        iridescenceThicknessMaximum: 520,
        clearcoat: 1,
        clearcoatRoughness: 0.04,
        specularIntensity: 1,
        specularColor: new THREE.Color('#dcebff'),
        sheen: 0.35,
        sheenRoughness: 0.25,
        sheenColor: new THREE.Color('#dcebff'),
        envMapIntensity: 2.6,
        flatShading: true,
        transparent: true,
        depthWrite: false,
        opacity: 0.56,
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
    if (!mat) return;

    const fade = THREE.MathUtils.clamp(
      lollipopState.glassOpacity * lollipopState.introOpacity,
      0,
      1,
    );

    // Base crystal facet opacity 0.56 at full glass so inner 2D schematic shines cleanly through obsidian facets
    mat.opacity = 0.56 * fade;
    mat.visible = fade > 0.008;

    WORK_COLOR.lerpColors(NEUTRAL_SHEEN, TABCRATE_SHEEN, lollipopState.accentMix);
    mat.specularColor.copy(WORK_COLOR);
    mat.sheenColor.copy(WORK_COLOR);
  });

  return <mesh geometry={geometry} material={material} renderOrder={2} />;
}
