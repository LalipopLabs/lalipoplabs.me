import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import {
  Color,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
} from 'three';

interface StripSpec {
  color: string;
  intensity: number;
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
}

const STUDIO_STRIPS: readonly StripSpec[] = [
  // Overhead high-contrast pure white studio key strip (crisp top catchlight, deep obsidian core)
  { color: '#ffffff', intensity: 4.8, position: [0, 5.6, 2.5], rotation: [Math.PI / 2, 0, 0], scale: [9.5, 1.6, 1] },
  // Left grazing bright silver strip
  { color: '#f4f4f5', intensity: 3.4, position: [-4.9, 2.1, 3.6], rotation: [0, Math.PI / 2.8, 0], scale: [1.5, 7.5, 1] },
  // Right grazing bright chrome strip
  { color: '#e4e4e7', intensity: 3.1, position: [4.9, 1.8, 3.4], rotation: [0, -Math.PI / 2.8, 0], scale: [1.4, 7.0, 1] },
  // Front-upper crisp white catchlight
  { color: '#ffffff', intensity: 3.0, position: [1.8, 2.6, 5.8], rotation: [0.25, -0.25, 0], scale: [1.0, 5.2, 1] },
  // Left-lower neutral cool-silver grazing rim card (zero baked hue)
  { color: '#d4d4d8', intensity: 2.2, position: [-4.8, -1.6, 2.8], rotation: [0.22, Math.PI / 2.6, 0], scale: [2.0, 8.0, 1] },
  // Right-lower neutral studio steel grazing edge card
  { color: '#a1a1aa', intensity: 1.8, position: [4.8, -2.0, 2.4], rotation: [0.2, -Math.PI / 2.5, 0], scale: [1.6, 6.4, 1] },
  // Back-upper crisp cool-white silhouette strip
  { color: '#e4e4e7', intensity: 2.6, position: [-1.8, 2.0, -5.2], rotation: [0, Math.PI, 0], scale: [6.8, 3.0, 1] },
  // Back monochrome steel rim
  { color: '#cbd5e1', intensity: 2.0, position: [1.2, 1.4, -5.6], rotation: [0, Math.PI, 0], scale: [5.8, 3.4, 1] },
  // Lower restrained studio-silver obsidian under-rim bounce card
  { color: '#d4d4d8', intensity: 1.6, position: [0, -4.6, 2.8], rotation: [-Math.PI / 2.2, 0, 0], scale: [9.0, 2.2, 1] },
];

/**
 * Lightweight pure-Three.js PMREM studio environment (zero @react-three/drei / RGBELoader bloat).
 */
export function StudioEnv() {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new PMREMGenerator(gl);
    pmrem.compileEquirectangularShader();

    const envScene = new Scene();
    const planeGeom = new PlaneGeometry(1, 1);
    const disposables: MeshBasicMaterial[] = [];

    for (const strip of STUDIO_STRIPS) {
      const col = new Color(strip.color).multiplyScalar(strip.intensity);
      const mat = new MeshBasicMaterial({
        color: col,
        side: DoubleSide,
        toneMapped: false,
      });
      disposables.push(mat);

      const mesh = new Mesh(planeGeom, mat);
      mesh.position.set(...strip.position);
      mesh.rotation.set(...strip.rotation);
      mesh.scale.set(...strip.scale);
      envScene.add(mesh);
    }

    const prevEnv = scene.environment;
    const renderTarget = pmrem.fromScene(envScene, 0.04);
    scene.environment = renderTarget.texture;

    return () => {
      scene.environment = prevEnv;
      renderTarget.dispose();
      pmrem.dispose();
      planeGeom.dispose();
      for (const mat of disposables) {
        mat.dispose();
      }
    };
  }, [gl, scene]);

  return null;
}
