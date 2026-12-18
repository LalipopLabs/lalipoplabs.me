import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { lollipopState } from '../lib/lollipopState';

interface WireframeSkeletonProps {
  edgesGeometry: THREE.BufferGeometry;
  /** Kept optional for compatibility with LollipopScene.tsx; intentionally unrendered. */
  logoGeometry?: THREE.BufferGeometry;
}

const SILVER_WHITE = new THREE.Color('#e4e4e7');
const PURE_WHITE = new THREE.Color('#ffffff');
const ICE_ACCENT = new THREE.Color('#82b4ff');
const PRISM_COLOR = new THREE.Color();
const BASE_COLOR = new THREE.Color();
const WORK_COLOR = new THREE.Color();

export function WireframeSkeleton({ edgesGeometry }: WireframeSkeletonProps) {
  const lineRef = useRef<THREE.LineSegments | null>(null);
  const elapsedRef = useRef(0);

  const outerMat = useMemo(
    () =>
      new THREE.LineBasicMaterial({
        color: '#e4e4e7',
        transparent: true,
        opacity: 0.14,
        blending: THREE.AdditiveBlending,
        depthTest: true,
        depthWrite: false,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      outerMat.dispose();
    };
  }, [outerMat]);

  useFrame((_, rawDelta) => {
    const lines = lineRef.current;
    const baseOpacity = THREE.MathUtils.clamp(
      lollipopState.wireOpacity * lollipopState.introOpacity,
      0,
      1,
    );

    const visible = baseOpacity > 0.008;
    if (lines) lines.visible = visible;
    if (!visible) return;

    elapsedRef.current += Math.min(rawDelta, 0.05);

    // Restrained specular edge accents on front facets during Beats 00-01,
    // ramping cleanly to crisp pure-white monochrome lines during Beat 02 X-ray.
    const xray = 1 - THREE.MathUtils.smoothstep(lollipopState.glassOpacity, 0.08, 0.65);
    const edgeGain = THREE.MathUtils.lerp(0.32, 0.88, xray);
    outerMat.opacity = Math.min(0.9, baseOpacity * edgeGain);

    const blue = THREE.MathUtils.clamp(lollipopState.blueMix, 0, 1);
    const prism = THREE.MathUtils.clamp(lollipopState.prismMix, 0, 1);
    const hue = (elapsedRef.current * 0.09 + 0.12) % 1;
    PRISM_COLOR.setHSL(hue, 0.48, 0.8);

    BASE_COLOR.copy(SILVER_WHITE).lerp(PURE_WHITE, xray);
    WORK_COLOR.copy(BASE_COLOR)
      .lerp(ICE_ACCENT, blue)
      .lerp(PRISM_COLOR, prism * 0.82);
    outerMat.color.copy(WORK_COLOR);
  });

  return (
    <lineSegments
      ref={lineRef}
      geometry={edgesGeometry}
      material={outerMat}
      renderOrder={2}
    />
  );
}
