import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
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
  const outerMat = useMemo(
    () =>
      new THREE.LineBasicMaterial({
        color: '#dcebff',
        transparent: true,
        opacity: 0.34,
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
        opacity: 0.45,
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
    const baseOpacity = lollipopState.wireOpacity * lollipopState.introOpacity;
    outerMat.opacity = baseOpacity;
    innerMat.opacity = Math.min(1, baseOpacity * 1.32);

    WORK_COLOR.lerpColors(CHROME_WHITE, ICE_ACCENT, lollipopState.accentMix);
    outerMat.color.copy(WORK_COLOR);

    WORK_COLOR.lerpColors(PURE_WHITE, ICE_ACCENT, lollipopState.accentMix * 0.72);
    innerMat.color.copy(WORK_COLOR);
  });

  return (
    <group renderOrder={2}>
      <lineSegments geometry={edgesGeometry} material={outerMat} />
      <lineSegments geometry={logoGeometry} material={innerMat} />
    </group>
  );
}
