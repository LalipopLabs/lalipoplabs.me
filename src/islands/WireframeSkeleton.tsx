import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { lollipopState } from '../lib/lollipopState';

interface WireframeSkeletonProps {
  edgesGeometry: THREE.BufferGeometry;
  logoGeometry: THREE.BufferGeometry;
}

const SILVER_WHITE = new THREE.Color('#e4e4e7');
const PURE_WHITE = new THREE.Color('#ffffff');
const ICE_ACCENT = new THREE.Color('#82b4ff');
const PRISM_COLOR = new THREE.Color();
const WORK_COLOR = new THREE.Color();

export function WireframeSkeleton({
  edgesGeometry,
  logoGeometry,
}: WireframeSkeletonProps) {
  const groupRef = useRef<THREE.Group | null>(null);
  const elapsedRef = useRef(0);

  const outerMat = useMemo(
    () =>
      new THREE.LineBasicMaterial({
        color: '#e4e4e7',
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

  useFrame((_, rawDelta) => {
    const group = groupRef.current;
    const baseOpacity = THREE.MathUtils.clamp(
      lollipopState.wireOpacity * lollipopState.introOpacity,
      0,
      1,
    );

    const visible = baseOpacity > 0.008;
    if (group) group.visible = visible;
    if (!visible) return;

    elapsedRef.current += Math.min(rawDelta, 0.05);

    outerMat.opacity = Math.min(0.42, baseOpacity * 0.28);
    innerMat.opacity = Math.min(1, baseOpacity * 1.65);

    const blue = THREE.MathUtils.clamp(lollipopState.blueMix, 0, 1);
    const prism = THREE.MathUtils.clamp(lollipopState.prismMix, 0, 1);
    const hue = (elapsedRef.current * 0.09 + 0.12) % 1;
    PRISM_COLOR.setHSL(hue, 0.48, 0.8);

    WORK_COLOR.copy(SILVER_WHITE)
      .lerp(ICE_ACCENT, blue)
      .lerp(PRISM_COLOR, prism * 0.82);
    outerMat.color.copy(WORK_COLOR);

    WORK_COLOR.copy(PURE_WHITE)
      .lerp(ICE_ACCENT, blue * 0.84)
      .lerp(PRISM_COLOR, prism * 0.72);
    innerMat.color.copy(WORK_COLOR);
  });

  return (
    <group ref={groupRef} renderOrder={2}>
      <lineSegments geometry={edgesGeometry} material={outerMat} />
      <lineSegments geometry={logoGeometry} material={innerMat} />
    </group>
  );
}
