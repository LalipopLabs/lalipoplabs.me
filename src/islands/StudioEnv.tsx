import { Environment, Lightformer } from '@react-three/drei';

export function StudioEnv() {
  return (
    <Environment resolution={256} frames={1}>
      {/* Overhead high-contrast pure white studio key strip */}
      <Lightformer
        form="rect"
        intensity={5.6}
        color="#ffffff"
        position={[0, 5.5, 2.5]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={[10, 1.8, 1]}
      />
      {/* Left grazing bright silver strip */}
      <Lightformer
        form="rect"
        intensity={4.6}
        color="#f4f4f5"
        position={[-4.8, 1.8, 3.6]}
        rotation={[0, Math.PI / 2.8, 0]}
        scale={[1.8, 9, 1]}
      />
      {/* Right grazing bright chrome strip */}
      <Lightformer
        form="rect"
        intensity={4.8}
        color="#e4e4e7"
        position={[4.8, 1.2, 3.4]}
        rotation={[0, -Math.PI / 2.8, 0]}
        scale={[1.8, 9, 1]}
      />
      {/* Front-upper crisp white catchlight */}
      <Lightformer
        form="rect"
        intensity={3.8}
        color="#ffffff"
        position={[1.8, 2.4, 5.8]}
        rotation={[0.25, -0.25, 0]}
        scale={[1.2, 6, 1]}
      />
      {/* Back monochrome steel rim */}
      <Lightformer
        form="rect"
        intensity={3.8}
        color="#d4d4d8"
        position={[0, 1.6, -5.5]}
        rotation={[0, Math.PI, 0]}
        scale={[8, 4.5, 1]}
      />
      {/* Lower silver under-rim */}
      <Lightformer
        form="rect"
        intensity={2.0}
        color="#a1a1aa"
        position={[0, -5, 2.4]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[8, 1.6, 1]}
      />
    </Environment>
  );
}
