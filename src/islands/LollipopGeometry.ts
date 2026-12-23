import {
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  EdgesGeometry,
  IcosahedronGeometry,
  LatheGeometry,
  Vector2,
} from 'three';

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
const HEAD_NORTH_POLE_Y = HEAD_CENTER_Y + HEAD_RADIUS; // ≈ +1.6082

const STICK_TOP_RADIUS = 0.036;
const STICK_TIP_RADIUS = 0.002;
const STICK_SIDES = 10; // 10-fold matches the 5-fold polar symmetry of the geodesic sphere
const STICK_POLE_OVERLAP = 0.013; // <= 0.015: watertight on Beats 00-01, invisible in Beat 02 X-ray
const STICK_TOP_Y = HEAD_SOUTH_POLE_Y + STICK_POLE_OVERLAP;
const STICK_BOTTOM_Y = toWorldY(SVG_STEM_TIP_Y); // ≈ -1.6211
const STICK_LENGTH = STICK_TOP_Y - STICK_BOTTOM_Y;
const STICK_CENTER_Y = (STICK_TOP_Y + STICK_BOTTOM_Y) * 0.5;

export const LOLLIPOP_METRICS = {
  headRadius: HEAD_RADIUS,
  headCenterY: HEAD_CENTER_Y,
  headSouthPoleY: HEAD_SOUTH_POLE_Y,
  headNorthPoleY: HEAD_NORTH_POLE_Y,
  stickBottomY: STICK_BOTTOM_Y,
  stickTopY: STICK_TOP_Y,
  totalHeight: HEAD_NORTH_POLE_Y - STICK_BOTTOM_Y,
} as const;

// Golden-ratio polar tilt: Three.js IcosahedronGeometry places its (±1, ±φ, 0) vertices
// in the XY plane, so rotating around Z aligns exact vertices onto (0, ±radius, 0) with
// perfect 5-fold pentagonal rings around both poles.
const GOLDEN_RATIO = (1 + Math.sqrt(5)) / 2;
const POLE_TILT_RAD = Math.atan(1 / GOLDEN_RATIO); // ≈ 31.7175°

// Tiny outward offsets to prevent z-fighting against the solid glass shell.
const HEAD_EDGE_SCALE = 1.003;
const STICK_EDGE_RADIAL_SCALE = 1.05;

function mergePositionNormals(geometries: BufferGeometry[]): BufferGeometry {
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

  const merged = new BufferGeometry();
  merged.setAttribute('position', new BufferAttribute(positions, 3));
  merged.computeVertexNormals();
  return merged;
}

function buildHeadGeometry(): BufferGeometry {
  const ico = new IcosahedronGeometry(HEAD_RADIUS, 1);
  ico.rotateZ(POLE_TILT_RAD);
  const nonIndexed = ico.index ? ico.toNonIndexed() : ico.clone();
  ico.dispose();
  nonIndexed.computeVertexNormals();
  return nonIndexed;
}

function buildStickGeometry(): BufferGeometry {
  const cyl = new CylinderGeometry(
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

function extractStickOuterEdges(stickLocal: BufferGeometry): Float32Array {
  const rawEdges = new EdgesGeometry(stickLocal, 1);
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
export function createCrystalGeometry(): BufferGeometry {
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
  _crystal?: BufferGeometry,
): BufferGeometry {
  const head = buildHeadGeometry();
  const headEdges = new EdgesGeometry(head, 1);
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

  const geom = new BufferGeometry();
  geom.setAttribute('position', new BufferAttribute(combined, 3));
  return geom;
}

/**
 * Smooth high-resolution candy lollipop head matching the obsidian lollipop's
 * exact center and radius, sculpted with a crisp defined equatorial candy ridge
 * that catches a sharp specular highlight line during the twirl.
 */
export function createCandyHeadGeometry(
  radialSegments = 72,
  profileSteps = 72,
): BufferGeometry {
  const points: Vector2[] = [];
  const ridgeAmplitude = HEAD_RADIUS * 0.052; // refined molded hard-candy equatorial seam
  const ridgeWidth = 0.15; // smooth sculptural shoulder that catches a clean specular rim

  for (let i = 0; i <= profileSteps; i++) {
    const t = i / profileSteps;
    const phi = -Math.PI * 0.5 + t * Math.PI; // south pole → north pole
    const gaussian = Math.exp(-Math.pow(phi / ridgeWidth, 2));
    // Slight flat crest on the ridge band for a classic molded-candy silhouette
    const ridge = ridgeAmplitude * Math.pow(gaussian, 0.85);
    const r = Math.max(0.0005, (HEAD_RADIUS + ridge) * Math.cos(phi));
    const y = HEAD_CENTER_Y + HEAD_RADIUS * Math.sin(phi);
    points.push(new Vector2(i === 0 || i === profileSteps ? 0 : r, y));
  }

  const lathe = new LatheGeometry(points, radialSegments);
  lathe.computeVertexNormals();
  return lathe;
}

/**
 * Clean cool-silver satin cylindrical stick aligned on the exact same vertical axis
 * (x = 0, z = 0) as the obsidian needle stick, featuring a gently rounded bottom tip,
 * a subtle tapered collar, and baked vertex contact-shadow shading right under the sphere
 * so it stands out unmistakably against #F5F5F7 Paper Light.
 */
export function createCandyStickGeometry(radialSegments = 32): BufferGeometry {
  const radius = 0.048;
  const collarTopRadius = 0.072;
  const bottomY = STICK_BOTTOM_Y;
  const tipCenterY = bottomY + radius;
  const collarStartY = HEAD_SOUTH_POLE_Y - 0.15;
  const collarTopY = HEAD_SOUTH_POLE_Y + 0.04;

  const points: Vector2[] = [];
  // Rounded hemispherical bottom tip
  const tipSteps = 10;
  for (let i = 0; i <= tipSteps; i++) {
    const theta = -Math.PI * 0.5 + (i / tipSteps) * (Math.PI * 0.5);
    const r = i === 0 ? 0 : radius * Math.cos(theta);
    const y = tipCenterY + radius * Math.sin(theta);
    points.push(new Vector2(r, y));
  }

  // Subdivided straight cylindrical shaft for smooth vertex contact-shadow falloff
  const shaftSteps = 14;
  for (let i = 1; i <= shaftSteps; i++) {
    const u = i / shaftSteps;
    const y = tipCenterY + (collarStartY - tipCenterY) * u;
    points.push(new Vector2(radius, y));
  }

  // Subtle sculpted collar easing into the candy head socket
  const collarSteps = 8;
  for (let i = 1; i <= collarSteps; i++) {
    const u = i / collarSteps;
    const smooth = u * u * (3 - 2 * u);
    const r = radius + (collarTopRadius - radius) * smooth;
    const y = collarStartY + (collarTopY - collarStartY) * u;
    points.push(new Vector2(r, y));
  }

  // Cap top cleanly inside the sphere
  points.push(new Vector2(0, collarTopY));

  const lathe = new LatheGeometry(points, radialSegments);
  lathe.computeVertexNormals();

  // Bake subtle cool-silver satin shaft with a soft top contact shadow directly beneath the sphere
  const posAttr = lathe.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);
  const shaftColor = new Color('#CBD5E1');
  const tipShadeColor = new Color('#94A3B8');
  const collarShadowColor = new Color('#475569');
  const tempColor = new Color();

  const shadowStartY = HEAD_SOUTH_POLE_Y - 0.36;
  const shadowEndY = HEAD_SOUTH_POLE_Y + 0.01;
  const tipFadeEndY = bottomY + 0.16;

  for (let i = 0; i < posAttr.count; i++) {
    const y = posAttr.getY(i);
    tempColor.copy(shaftColor);

    if (y > shadowStartY) {
      const k = Math.min(1, Math.max(0, (y - shadowStartY) / (shadowEndY - shadowStartY)));
      const smooth = k * k * (3 - 2 * k);
      tempColor.lerp(collarShadowColor, smooth * 0.85);
    } else if (y < tipFadeEndY) {
      const k = Math.min(1, Math.max(0, (tipFadeEndY - y) / Math.max(0.01, tipFadeEndY - bottomY)));
      tempColor.lerp(tipShadeColor, k * 0.35);
    }

    colors[i * 3] = tempColor.r;
    colors[i * 3 + 1] = tempColor.g;
    colors[i * 3 + 2] = tempColor.b;
  }

  lathe.setAttribute('color', new BufferAttribute(colors, 3));
  return lathe;
}

/**
 * Empty placeholder geometry retained solely to preserve the existing export signature.
 */
export function createLogoGraphGeometry(): BufferGeometry {
  const geom = new BufferGeometry();
  geom.setAttribute('position', new BufferAttribute(new Float32Array(0), 3));
  return geom;
}
