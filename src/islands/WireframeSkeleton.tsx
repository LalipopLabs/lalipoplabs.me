import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { lollipopState } from '../lib/lollipopState';

interface WireframeSkeletonProps {
  edgesGeometry: THREE.BufferGeometry;
  logoGeometry: THREE.BufferGeometry;
}

const CHROME_WHITE = new THREE.Color('#dcebff');
const ICE_ACCENT = new THREE.Color('#82b4ff');
const PURE_WHITE = new THREE.Color('#ffffff');
const WORK_COLOR = new THREE.Color();

export function WireframeSkeleton({
  edgesGeometry,
  logoGeometry,
}: WireframeSkeletonProps) {
  const groupRef = useRef<THREE.Group | null>(null);

  const outerMat = useMemo(
    () =>
      new THREE.LineBasicMaterial({
        color: '#dcebff',
        transparent: true,
        opacity: 0.14,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    [],
  );

  const innerMat = useMemo(
    () =>
      new THREE.LineBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      outerMat.dispose();
      innerMat.dispose();
    };
  }, [outerMat, innerMat]);

  useFrame(() => {
    const group = groupRef.current;
    const baseOpacity = THREE.MathUtils.clamp(
      lollipopState.wireOpacity * lollipopState.introOpacity,
      0,
      1,
    );

    const visible = baseOpacity > 0.008;
    if (group) group.visible = visible;
    if (!visible) return;

    // Keep 3D lathe rings subtle so canonical 2D logo silhouette dominates
    outerMat.opacity = Math.min(0.42, baseOpacity * 0.28);
    innerMat.opacity = Math.min(1, baseOpacity * 1.65);

    WORK_COLOR.lerpColors(CHROME_WHITE, ICE_ACCENT, lollipopState.accentMix);
    outerMat.color.copy(WORK_COLOR);

    WORK_COLOR.lerpColors(PURE_WHITE, ICE_ACCENT, lollipopState.accentMix * 0.8);
    innerMat.color.copy(WORK_COLOR);
  });

  return (
    <group ref={groupRef} renderOrder={2}>
      <lineSegments geometry={edgesGeometry} material={outerMat} />
      <lineSegments geometry={logoGeometry} material={innerMat} />
    </group>
  );
}
