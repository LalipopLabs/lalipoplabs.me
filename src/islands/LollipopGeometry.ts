import * as THREE from 'three';

/**
 * Canonical LalipopLabs world-space framing constants.
 * Matches the existing Hero / Beat 01 silhouette scale and vertical span
 * (total height ≈ 3.23 units, head radius ≈ 0.748 units, symmetry axis x = 0).
 */
const SVG_TOP_Y = 134;
const SVG_HEAD_BOTTOM_Y = 488;
const SVG_STEM_TIP_Y = 888;
const SVG_MID_Y = (SVG_TOP_Y + SVG_STEM_TIP_Y) * 0.5;
const WORLD_SCALE = 0.0043;

function toWorldY(svgY: number): number {
  return -(svgY - SVG_MID_Y) * WORLD_SCALE;
}

const HEAD_RADIUS = 174 * WORLD_SCALE; // ≈ 0.7482 units (matches existing equator width)
const HEAD_CENTER_Y = (toWorldY(SVG_TOP_Y) + toWorldY(SVG_HEAD_BOTTOM_Y)) * 0.5; // ≈ +0.8600
const HEAD_SOUTH_POLE_Y = HEAD_CENTER_Y - HEAD_RADIUS; // ≈ +0.1118

const STICK_TOP_RADIUS = 0.036;
const STICK_TIP_RADIUS = 0.002;
const STICK_SIDES = 10; // 10-fold matches the 5-fold polar symmetry of the geodesic sphere
const STICK_POLE_OVERLAP = 0.013; // <= 0.015: watertight on Beats 00-01, invisible in Beat 02 X-ray
const STICK_TOP_Y = HEAD_SOUTH_POLE_Y + STICK_POLE_OVERLAP;
const STICK_BOTTOM_Y = toWorldY(SVG_STEM_TIP_Y); // ≈ -1.6211
const STICK_LENGTH = STICK_TOP_Y - STICK_BOTTOM_Y;
const STICK_CENTER_Y = (STICK_TOP_Y + STICK_BOTTOM_Y) * 0.5;

// Golden-ratio polar tilt: Three.js IcosahedronGeometry places its (±1, ±φ, 0) vertices
// in the XY plane, so rotating around Z aligns exact vertices onto (0, ±radius, 0) with
// perfect 5-fold pentagonal rings around both poles.
const GOLDEN_RATIO = (1 + Math.sqrt(5)) / 2;
const POLE_TILT_RAD = Math.atan(1 / GOLDEN_RATIO); // ≈ 31.7175°

// Tiny outward offsets to prevent z-fighting against the solid glass shell.
const HEAD_EDGE_SCALE = 1.003;
const STICK_EDGE_RADIAL_SCALE = 1.05;

function mergePositionNormals(geometries: THREE.BufferGeometry[]): THREE.BufferGeometry {
  let totalVertices = 0;
  for (const geom of geometries) {
    totalVertices += geom.attributes.position.count;
  }

  const positions = new Float32Array(totalVertices * 3);
  let vertexOffset = 0;

  for (const geom of geometries) {
    const posAttr = geom.attributes.position;
    positions.set(posAttr.array as Float32Array, vertexOffset * 3);
    vertexOffset += posAttr.count;
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.computeVertexNormals();
  return merged;
}

function buildHeadGeometry(): THREE.BufferGeometry {
  const ico = new THREE.IcosahedronGeometry(HEAD_RADIUS, 1);
  ico.rotateZ(POLE_TILT_RAD);
  const nonIndexed = ico.index ? ico.toNonIndexed() : ico.clone();
  ico.dispose();
  nonIndexed.computeVertexNormals();
  return nonIndexed;
}

function buildStickGeometry(): THREE.BufferGeometry {
  const cyl = new THREE.CylinderGeometry(
    STICK_TOP_RADIUS,
    STICK_TIP_RADIUS,
    STICK_LENGTH,
    STICK_SIDES,
    1,
    true, // open-ended top & needle tip (no inner cap disc inside the hollow sphere)
  );
  // Align a stick facet ridge cleanly with the geodesic head's X-axis polar edge.
  cyl.rotateY(Math.PI / 2);
  const nonIndexed = cyl.index ? cyl.toNonIndexed() : cyl.clone();
  cyl.dispose();
  nonIndexed.computeVertexNormals();
  return nonIndexed;
}

function extractStickOuterEdges(stickLocal: THREE.BufferGeometry): Float32Array {
  const rawEdges = new THREE.EdgesGeometry(stickLocal, 1);
  const src = rawEdges.attributes.position.array as Float32Array;
  const maxY = STICK_LENGTH * 0.5 - 0.001;
  const kept: number[] = [];

  for (let i = 0; i < src.length; i += 6) {
    const y0 = src[i + 1];
    const y1 = src[i + 4];
    // Omit the hidden top-rim ring sitting inside the south-pole socket so Beat 02 X-ray
    // stays completely clean with zero floating horizontal ring inside the sphere.
    if (y0 > maxY && y1 > maxY) continue;

    kept.push(
      src[i] * STICK_EDGE_RADIAL_SCALE,
      y0 + STICK_CENTER_Y,
      src[i + 2] * STICK_EDGE_RADIAL_SCALE,
      src[i + 3] * STICK_EDGE_RADIAL_SCALE,
      y1 + STICK_CENTER_Y,
      src[i + 5] * STICK_EDGE_RADIAL_SCALE,
    );
  }

  rawEdges.dispose();
  return new Float32Array(kept);
}

/**
 * True 360°-symmetric 80-facet geodesic sphere + radially symmetric 10-sided
 * tapered needle stick. Non-indexed with crisp flat triangle normals.
 */
export function createCrystalGeometry(): THREE.BufferGeometry {
  const head = buildHeadGeometry();
  head.translate(0, HEAD_CENTER_Y, 0);

  const stick = buildStickGeometry();
  stick.translate(0, STICK_CENTER_Y, 0);

  const merged = mergePositionNormals([head, stick]);
  head.dispose();
  stick.dispose();
  return merged;
}

/**
 * Outer 3D facet edges ONLY — zero internal lines or planar ribs.
 * Head edges are scaled radially around the head center (1.003) before translation;
 * stick edges are scaled radially around the Y axis (1.05) with the hidden top cap omitted.
 */
export function createCrystalEdgesGeometry(
  _crystal?: THREE.BufferGeometry,
): THREE.BufferGeometry {
  const head = buildHeadGeometry();
  const headEdges = new THREE.EdgesGeometry(head, 1);
  headEdges.scale(HEAD_EDGE_SCALE, HEAD_EDGE_SCALE, HEAD_EDGE_SCALE);
  headEdges.translate(0, HEAD_CENTER_Y, 0);
  const headArray = headEdges.attributes.position.array as Float32Array;

  const stick = buildStickGeometry();
  const stickArray = extractStickOuterEdges(stick);

  const combined = new Float32Array(headArray.length + stickArray.length);
  combined.set(headArray, 0);
  combined.set(stickArray, headArray.length);

  head.dispose();
  headEdges.dispose();
  stick.dispose();

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(combined, 3));
  return geom;
}

/**
 * Empty placeholder geometry retained solely to preserve the existing export signature
 * for LollipopScene.tsx. Zero interior geometry exists inside the geodesic sphere.
 */
export function createLogoGraphGeometry(): THREE.BufferGeometry {
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(0), 3));
  return geom;
}
