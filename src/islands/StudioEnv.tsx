import { Environment, Lightformer } from '@react-three/drei';

export function StudioEnv() {
  return (
    <Environment resolution={256} frames={1}>
      {/* Overhead high-contrast white studio key strip */}
      <Lightformer
        form="rect"
        intensity={5.2}
        color="#ffffff"
        position={[0, 5.5, 2.5]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={[10, 1.8, 1]}
      />
      {/* Left grazing chrome/frost strip for sharp facet reflection */}
      <Lightformer
        form="rect"
        intensity={4.2}
        color="#dcebff"
        position={[-4.8, 1.8, 3.6]}
        rotation={[0, Math.PI / 2.8, 0]}
        scale={[1.8, 9, 1]}
      />
      {/* Right holographic ice-blue rim strip */}
      <Lightformer
        form="rect"
        intensity={4.8}
        color="#82b4ff"
        position={[4.8, 1.2, 3.4]}
        rotation={[0, -Math.PI / 2.8, 0]}
        scale={[1.8, 9, 1]}
      />
      {/* Front-upper catchlight for iridescent crystal facets */}
      <Lightformer
        form="rect"
        intensity={3.4}
        color="#ffffff"
        position={[1.8, 2.4, 5.8]}
        rotation={[0.25, -0.25, 0]}
        scale={[1.2, 6, 1]}
      />
      {/* Back steel halo strip */}
      <Lightformer
        form="rect"
        intensity={3.8}
        color="#a9c7ee"
        position={[0, 1.6, -5.5]}
        rotation={[0, Math.PI, 0]}
        scale={[8, 4.5, 1]}
      />
      {/* Lower ice under-rim */}
      <Lightformer
        form="rect"
        intensity={1.9}
        color="#82b4ff"
        position={[0, -5, 2.4]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[8, 1.6, 1]}
      />
    </Environment>
  );
}
