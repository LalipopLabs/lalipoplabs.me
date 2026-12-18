import { Environment, Lightformer } from '@react-three/drei';

export function StudioEnv() {
  return (
    <Environment resolution={256} frames={1}>
      {/* Top crisp obsidian key strip */}
      <Lightformer
        form="rect"
        intensity={3.6}
        color="#ffffff"
        position={[0, 5, 2]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={[10, 1.4, 1]}
      />
      {/* Left cool frost rim */}
      <Lightformer
        form="rect"
        intensity={2.6}
        color="#dcebff"
        position={[-6, 0.8, 1.5]}
        rotation={[0, Math.PI / 2, 0]}
        scale={[1.4, 8.5, 1]}
      />
      {/* Right holographic ice rim */}
      <Lightformer
        form="rect"
        intensity={2.9}
        color="#82b4ff"
        position={[6, 0.6, 1.5]}
        rotation={[0, -Math.PI / 2, 0]}
        scale={[1.4, 8.5, 1]}
      />
      {/* Front-right vertical catchlight */}
      <Lightformer
        form="rect"
        intensity={1.9}
        color="#ffffff"
        position={[2.4, 1.8, 6]}
        rotation={[0, 0, 0]}
        scale={[0.7, 5.5, 1]}
      />
      {/* Back steel halo strip */}
      <Lightformer
        form="rect"
        intensity={2.4}
        color="#a9c7ee"
        position={[0, 1.5, -6]}
        rotation={[0, Math.PI, 0]}
        scale={[7, 4, 1]}
      />
      {/* Subtle lower bounce */}
      <Lightformer
        form="rect"
        intensity={1.1}
        color="#8fa8c7"
        position={[0, -5, 1.5]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[8, 1.2, 1]}
      />
    </Environment>
  );
}
