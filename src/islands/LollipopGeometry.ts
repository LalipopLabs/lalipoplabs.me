import * as THREE from 'three';

/**
 * Canonical LalipopLabs mark geometry mapped into Three.js world space.
 * Source coordinates from DESIGN.md §5 (1024 grid, symmetry axis x = 512).
 */
const SVG_AXIS_X = 512;
const SVG_TOP_Y = 134;
const SVG_STEM_TIP_Y = 888; // Matches 1:2.09 visual aspect ratio (754 / 361 ≈ 2.09)
const SVG_MID_Y = (SVG_TOP_Y + SVG_STEM_TIP_Y) * 0.5;
const WORLD_SCALE = 0.0043; // Total height ≈ 3.24 units, head radius ≈ 0.748 units

function toWorldX(svgX: number): number {
  return (svgX - SVG_AXIS_X) * WORLD_SCALE;
}

function toWorldY(svgY: number): number {
  return -(svgY - SVG_MID_Y) * WORLD_SCALE;
}

/**
 * Octagonal crystal + tapered needle LatheGeometry (8 radial facets, flat normals).
 * Built bottom-to-top so Three.js computes outward-facing normals.
 */
export function createCrystalGeometry(): THREE.BufferGeometry {
  const profile: THREE.Vector2[] = [
    new THREE.Vector2(0.002, toWorldY(SVG_STEM_TIP_Y)), // Needle tip
    new THREE.Vector2(toWorldX(523), toWorldY(486)),    // Needle collar
    new THREE.Vector2(toWorldX(512) + 0.02, toWorldY(490)), // Head base
    new THREE.Vector2(toWorldX(642), toWorldY(427)),    // Lower shoulder (LR)
    new THREE.Vector2(toWorldX(686), toWorldY(307)),    // Equator (R)
    new THREE.Vector2(toWorldX(642), toWorldY(187)),    // Upper shoulder (UR)
    new THREE.Vector2(0.002, toWorldY(SVG_TOP_Y)),      // Top apex (T)
  ];

  const lathe = new THREE.LatheGeometry(profile, 8);
  const geom = lathe.toNonIndexed();
  lathe.dispose();
  geom.computeVertexNormals();
  return geom;
}

/**
 * Crisp structural edges of the 3D faceted crystal (omits diagonal triangulation).
 */
export function createCrystalEdgesGeometry(crystal: THREE.BufferGeometry): THREE.EdgesGeometry {
  return new THREE.EdgesGeometry(crystal, 12);
}

/**
 * Exact canonical 2D SVG architectural graph (#outer, #inner, #ribs, #stem)
 * projected onto the z = 0 core plane inside the crystal.
 */
export function createLogoGraphGeometry(): THREE.BufferGeometry {
  const t: [number, number] = [toWorldX(512), toWorldY(134)];
  const ur: [number, number] = [toWorldX(642), toWorldY(187)];
  const r: [number, number] = [toWorldX(686), toWorldY(307)];
  const lr: [number, number] = [toWorldX(642), toWorldY(427)];
  const b: [number, number] = [toWorldX(512), toWorldY(490)];
  const ll: [number, number] = [toWorldX(382), toWorldY(427)];
  const l: [number, number] = [toWorldX(338), toWorldY(307)];
  const ul: [number, number] = [toWorldX(382), toWorldY(187)];

  const eqL: [number, number] = [toWorldX(382), toWorldY(299.5)];
  const eqR: [number, number] = [toWorldX(642), toWorldY(299.5)];

  const stemL: [number, number] = [toWorldX(505), toWorldY(486)];
  const stemR: [number, number] = [toWorldX(519), toWorldY(486)];
  const stemTip: [number, number] = [toWorldX(512), toWorldY(SVG_STEM_TIP_Y)];

  const segments: Array<[[number, number], [number, number]]> = [
    // #outer octagon
    [t, ur],
    [ur, r],
    [r, lr],
    [lr, b],
    [b, ll],
    [ll, l],
    [l, ul],
    [ul, t],
    // #inner frame (verticals + top chord + equator bar)
    [ul, ll],
    [ur, lr],
    [ul, ur],
    [eqL, eqR],
    // #ribs (kite + central spine)
    [t, eqL],
    [eqL, b],
    [b, eqR],
    [eqR, t],
    [t, b],
    // #stem needle
    [stemL, stemTip],
    [stemTip, stemR],
  ];

  const positions = new Float32Array(segments.length * 6);
  for (let i = 0; i < segments.length; i += 1) {
    const [a, c] = segments[i];
    const offset = i * 6;
    positions[offset] = a[0];
    positions[offset + 1] = a[1];
    positions[offset + 2] = 0;
    positions[offset + 3] = c[0];
    positions[offset + 4] = c[1];
    positions[offset + 5] = 0;
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  return geom;
}
