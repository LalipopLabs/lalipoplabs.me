import { Canvas, useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { lollipopState, pointerState } from '../lib/lollipopState';
import { GlassShell } from './GlassShell';
import {
  createCrystalEdgesGeometry,
  createCrystalGeometry,
  createLogoGraphGeometry,
} from './LollipopGeometry';
import { ScanlineShell } from './ScanlineShell';
import { StudioEnv } from './StudioEnv';
import { WireframeSkeleton } from './WireframeSkeleton';

interface LollipopSceneProps {
  onReady?: () => void;
  onContextLost?: () => void;
}

function LollipopRig({ onReady }: { onReady?: () => void }) {
  const groupRef = useRef<THREE.Group | null>(null);
  const pointerLightRef = useRef<THREE.PointLight | null>(null);
  const readyNotifiedRef = useRef(false);
  const elapsedRef = useRef(0);

  const tiltRef = useRef({ x: 0, y: 0 });
  const lightPosRef = useRef({ x: 2.2, y: 1.5 });

  const crystalGeometry = useMemo(() => createCrystalGeometry(), []);
  const edgesGeometry = useMemo(
    () => createCrystalEdgesGeometry(crystalGeometry),
    [crystalGeometry],
  );
  const logoGeometry = useMemo(() => createLogoGraphGeometry(), []);

  useEffect(() => {
    return () => {
      crystalGeometry.dispose();
      edgesGeometry.dispose();
      logoGeometry.dispose();
    };
  }, [crystalGeometry, edgesGeometry, logoGeometry]);

  useFrame((_, rawDelta) => {
    if (!readyNotifiedRef.current) {
      readyNotifiedRef.current = true;
      onReady?.();
    }

    if (typeof document !== 'undefined' && document.hidden) return;

    const delta = Math.min(rawDelta, 0.05);
    elapsedRef.current += delta;

    const group = groupRef.current;
    if (!group) return;

    const targetTiltX = pointerState.active ? -pointerState.y * 0.14 : 0;
    const targetTiltY = pointerState.active ? pointerState.x * 0.22 : 0;

    tiltRef.current.x = THREE.MathUtils.damp(
      tiltRef.current.x,
      targetTiltX,
      6.5,
      delta,
    );
    tiltRef.current.y = THREE.MathUtils.damp(
      tiltRef.current.y,
      targetTiltY,
      6.5,
      delta,
    );

    const calmBreath = Math.sin(elapsedRef.current * 0.9) * 0.014;
    const s = lollipopState.scale * lollipopState.introScale;

    group.position.set(
      lollipopState.posX,
      lollipopState.posY + calmBreath,
      lollipopState.posZ,
    );
    group.rotation.set(
      lollipopState.rotX + tiltRef.current.x,
      lollipopState.rotY + tiltRef.current.y,
      lollipopState.rotZ,
    );
    group.scale.set(s, s, s);

    const pLight = pointerLightRef.current;
    if (pLight) {
      const lx = lollipopState.posX + (pointerState.active ? pointerState.x * 2.4 : 1.4);
      const ly = lollipopState.posY + (pointerState.active ? pointerState.y * 2.0 : 1.2);
      lightPosRef.current.x = THREE.MathUtils.damp(lightPosRef.current.x, lx, 5.5, delta);
      lightPosRef.current.y = THREE.MathUtils.damp(lightPosRef.current.y, ly, 5.5, delta);
      pLight.position.set(lightPosRef.current.x, lightPosRef.current.y, 2.8);
      pLight.intensity = 3.2 + lollipopState.accentMix * 1.6;
      pLight.color.setRGB(
        THREE.MathUtils.lerp(0.86, 0.51, lollipopState.accentMix),
        THREE.MathUtils.lerp(0.92, 0.706, lollipopState.accentMix),
        1.0,
      );
    }
  });

  return (
    <>
      <ambientLight intensity={0.28} color="#a9c7ee" />
      <directionalLight position={[4.5, 5.5, 4.5]} intensity={1.9} color="#ffffff" />
      <directionalLight position={[-4.5, -2, -3]} intensity={1.2} color="#82b4ff" />
      <pointLight
        ref={pointerLightRef}
        position={[2.2, 1.5, 2.8]}
        intensity={3.2}
        distance={10}
        decay={2}
        color="#dcebff"
      />
      <StudioEnv />

      <group ref={groupRef}>
        <WireframeSkeleton
          edgesGeometry={edgesGeometry}
          logoGeometry={logoGeometry}
        />
        <GlassShell geometry={crystalGeometry} />
        <ScanlineShell geometry={crystalGeometry} />
      </group>
    </>
  );
}

export function LollipopScene({ onReady, onContextLost }: LollipopSceneProps) {
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      cleanupRef.current?.();
    };
  }, []);

  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0, 0, 7.2], fov: 36, near: 0.1, far: 50 }}
      gl={{
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      }}
      style={{ width: '100%', height: '100%', pointerEvents: 'none' }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.25;
        gl.setClearColor(0x000000, 0);

        const canvas = gl.domElement;
        const handleContextLost = (event: Event) => {
          event.preventDefault();
          onContextLost?.();
        };
        canvas.addEventListener('webglcontextlost', handleContextLost);
        cleanupRef.current = () => {
          canvas.removeEventListener('webglcontextlost', handleContextLost);
        };
      }}
    >
      <LollipopRig onReady={onReady} />
    </Canvas>
  );
}
