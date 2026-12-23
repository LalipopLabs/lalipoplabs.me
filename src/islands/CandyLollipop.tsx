import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
  Color,
  FrontSide,
  MathUtils,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  type Group,
  type Mesh,
} from 'three';
import { lollipopState } from '../lib/lollipopState';
import {
  createCandyHeadGeometry,
  createCandyStickGeometry,
  LOLLIPOP_METRICS,
} from './LollipopGeometry';

/**
 * Solid glossy lacquered rose-candy lollipop (ZERO transmission / zero bleed-through).
 * Pairs a deep studio rose-pink MeshPhysicalMaterial (#EC4899 base, #DB2777 sheen/depth,
 * clearcoat 1.0, razor-sharp specular highlights) with a clearly defined equatorial candy
 * ridge and a cool-silver satin stick (#CBD5E1 with baked top collar contact shadow).
 */
export function CandyLollipop() {
  const groupRef = useRef<Group | null>(null);
  const headMeshRef = useRef<Mesh | null>(null);
  const stickMeshRef = useRef<Mesh | null>(null);

  const headGeometry = useMemo(() => createCandyHeadGeometry(72, 72), []);
  const stickGeometry = useMemo(() => createCandyStickGeometry(32), []);

  // Rich solid lacquered rose-candy glass — opaque at full mix so background text
  // and the frosted mist edge NEVER bleed muddily through the sphere.
  const candyMaterial = useMemo(
    () =>
      new MeshPhysicalMaterial({
        color: '#EC4899',
        emissive: new Color('#9D174D'),
        emissiveIntensity: 0.16,
        metalness: 0.04,
        roughness: 0.16,
        ior: 1.54,
        reflectivity: 0.92,
        clearcoat: 1.0,
        clearcoatRoughness: 0.16,
        specularIntensity: 1.0,
        specularColor: new Color('#FFFFFF'),
        sheen: 0.42,
        sheenRoughness: 0.32,
        sheenColor: new Color('#FBCFE8'),
        envMapIntensity: 0.2,
        transparent: true,
        opacity: 0.0,
        depthWrite: true,
        side: FrontSide,
      }),
    [],
  );

  // Cool-silver satin stick (#CBD5E1 + baked vertex collar shadow beneath the candy head)
  const stickMaterial = useMemo(
    () =>
      new MeshStandardMaterial({
        color: '#FFFFFF',
        vertexColors: true,
        roughness: 0.36,
        metalness: 0.22,
        envMapIntensity: 0.65,
        transparent: true,
        opacity: 0.0,
        depthWrite: true,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      headGeometry.dispose();
      stickGeometry.dispose();
      candyMaterial.dispose();
      stickMaterial.dispose();
    };
  }, [headGeometry, stickGeometry, candyMaterial, stickMaterial]);

  useFrame(() => {
    const group = groupRef.current;
    if (!group) return;

    const alpha = MathUtils.clamp(
      lollipopState.candyMix * lollipopState.introOpacity,
      0,
      1,
    );
    const visible = alpha > 0.008;
    group.visible = visible;
    if (!visible) return;

    // Full 1.0 opacity once past the tight mid-twirl swap window so zero text bleeds through
    const solidAlpha = alpha >= 0.98 ? 1.0 : alpha;
    candyMaterial.opacity = solidAlpha;
    candyMaterial.depthWrite = solidAlpha > 0.2;
    stickMaterial.opacity = solidAlpha;
    stickMaterial.depthWrite = solidAlpha > 0.2;
  });

  return (
    <group ref={groupRef} visible={false} name="candy-lollipop" userData={{ headY: LOLLIPOP_METRICS.headCenterY }}>
      <mesh
        ref={stickMeshRef}
        geometry={stickGeometry}
        material={stickMaterial}
        renderOrder={1}
      />
      <mesh
        ref={headMeshRef}
        geometry={headGeometry}
        material={candyMaterial}
        renderOrder={2}
      />
    </group>
  );
}
