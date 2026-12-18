import { Canvas, useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { lollipopState, lollipopTarget, pointerState } from '../lib/lollipopState';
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

const MONO_KEY = new THREE.Color('#f4f4f5');
const MONO_RIM = new THREE.Color('#d4d4d8');
const ICE_ACCENT = new THREE.Color('#82b4ff');
const PRISM_LIGHT = new THREE.Color();
const WORK_COLOR = new THREE.Color();

function LollipopRig({ onReady }: { onReady?: () => void }) {
  const groupRef = useRef<THREE.Group | null>(null);
  const rimLightRef = useRef<THREE.DirectionalLight | null>(null);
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

    // Smoothly damp live render state toward deterministic scroll target
    const k = 10;
    lollipopState.posX = THREE.MathUtils.damp(lollipopState.posX, lollipopTarget.posX, k, delta);
    lollipopState.posY = THREE.MathUtils.damp(lollipopState.posY, lollipopTarget.posY, k, delta);
    lollipopState.posZ = THREE.MathUtils.damp(lollipopState.posZ, lollipopTarget.posZ, k, delta);
    lollipopState.rotX = THREE.MathUtils.damp(lollipopState.rotX, lollipopTarget.rotX, k, delta);
    lollipopState.rotY = THREE.MathUtils.damp(lollipopState.rotY, lollipopTarget.rotY, k, delta);
    lollipopState.rotZ = THREE.MathUtils.damp(lollipopState.rotZ, lollipopTarget.rotZ, k, delta);
    lollipopState.scale = THREE.MathUtils.damp(lollipopState.scale, lollipopTarget.scale, k, delta);
    lollipopState.glassOpacity = THREE.MathUtils.damp(
      lollipopState.glassOpacity,
      lollipopTarget.glassOpacity,
      k,
      delta,
    );
    lollipopState.wireOpacity = THREE.MathUtils.damp(
      lollipopState.wireOpacity,
      lollipopTarget.wireOpacity,
      k,
      delta,
    );
    lollipopState.blueMix = THREE.MathUtils.damp(
      lollipopState.blueMix,
      lollipopTarget.blueMix,
      k,
      delta,
    );
    lollipopState.prismMix = THREE.MathUtils.damp(
      lollipopState.prismMix,
      lollipopTarget.prismMix,
      k,
      delta,
    );
    lollipopState.scanlineOpacity = THREE.MathUtils.damp(
      lollipopState.scanlineOpacity,
      lollipopTarget.scanlineOpacity,
      k,
      delta,
    );
    lollipopState.scanlineProgress = THREE.MathUtils.damp(
      lollipopState.scanlineProgress,
      lollipopTarget.scanlineProgress,
      k,
      delta,
    );
    lollipopState.introOpacity = THREE.MathUtils.damp(
      lollipopState.introOpacity,
      lollipopTarget.introOpacity,
      k,
      delta,
    );
    lollipopState.introScale = THREE.MathUtils.damp(
      lollipopState.introScale,
      lollipopTarget.introScale,
      k,
      delta,
    );

    const group = groupRef.current;
    if (!group) return;

    const maxVis =
      Math.max(
        lollipopState.glassOpacity,
        lollipopState.wireOpacity,
        lollipopState.scanlineOpacity,
      ) * lollipopState.introOpacity;
    const isVisible = maxVis > 0.008;
    group.visible = isVisible;
    if (!isVisible) return;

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

    // Restrained zero-G additive idle motion across all visible beats (never gated to Beat 00)
    const elapsed = elapsedRef.current;
    const idleRotY = Math.sin(elapsed * 0.42) * 0.14;
    const idlePosY = Math.sin(elapsed * 0.72) * 0.045;
    const idleRotX = Math.sin(elapsed * 0.36) * 0.025;
    const idleRotZ = Math.cos(elapsed * 0.29) * 0.02;
    const s = lollipopState.scale * lollipopState.introScale;

    group.position.set(
      lollipopState.posX,
      lollipopState.posY + idlePosY,
      lollipopState.posZ,
    );
    group.rotation.set(
      lollipopState.rotX + tiltRef.current.x + idleRotX,
      lollipopState.rotY + tiltRef.current.y + idleRotY,
      lollipopState.rotZ + idleRotZ,
    );
    group.scale.set(s, s, s);

    const blue = THREE.MathUtils.clamp(lollipopState.blueMix, 0, 1);
    const prism = THREE.MathUtils.clamp(lollipopState.prismMix, 0, 1);
    const hue = (elapsedRef.current * 0.09) % 1;
    PRISM_LIGHT.setHSL(hue, 0.45, 0.78);

    const rim = rimLightRef.current;
    if (rim) {
      WORK_COLOR.copy(MONO_RIM)
        .lerp(ICE_ACCENT, blue)
        .lerp(PRISM_LIGHT, prism * 0.85);
      rim.color.copy(WORK_COLOR);
      rim.intensity = 1.9 + blue * 1.4 + prism * 1.1;
    }

    const pLight = pointerLightRef.current;
    if (pLight) {
      const lx = lollipopState.posX + (pointerState.active ? pointerState.x * 2.4 : 1.5);
      const ly = lollipopState.posY + (pointerState.active ? pointerState.y * 2.0 : 1.3);
      lightPosRef.current.x = THREE.MathUtils.damp(lightPosRef.current.x, lx, 5.5, delta);
      lightPosRef.current.y = THREE.MathUtils.damp(lightPosRef.current.y, ly, 5.5, delta);
      pLight.position.set(lightPosRef.current.x, lightPosRef.current.y, 2.8);
      pLight.intensity = 3.6 + blue * 1.8 + prism * 1.5;

      WORK_COLOR.copy(MONO_KEY)
        .lerp(ICE_ACCENT, blue)
        .lerp(PRISM_LIGHT, prism * 0.85);
      pLight.color.copy(WORK_COLOR);
    }
  });

  return (
    <>
      <ambientLight intensity={0.34} color="#e4e4e7" />
      <directionalLight position={[4.5, 5.5, 4.5]} intensity={2.5} color="#ffffff" />
      <directionalLight
        ref={rimLightRef}
        position={[-4.5, -1.5, 2.5]}
        intensity={1.9}
        color="#d4d4d8"
      />
      <pointLight
        ref={pointerLightRef}
        position={[2.2, 1.5, 2.8]}
        intensity={3.6}
        distance={10}
        decay={2}
        color="#f4f4f5"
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
        gl.toneMappingExposure = 1.28;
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
