import { Canvas, useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
  ACESFilmicToneMapping,
  Color,
  MathUtils,
  type DirectionalLight,
  type Group,
  type PointLight,
} from 'three';
import { lollipopState, lollipopTarget, pointerState } from '../lib/lollipopState';
import { GlassShell } from './GlassShell';
import {
  createCrystalEdgesGeometry,
  createCrystalGeometry,
} from './LollipopGeometry';
import { ScanlineShell } from './ScanlineShell';
import { StudioEnv } from './StudioEnv';
import { WireframeSkeleton } from './WireframeSkeleton';

interface LollipopSceneProps {
  onReady?: () => void;
  onContextLost?: () => void;
}

const MONO_KEY = new Color('#f4f4f5');
const STUDIO_ROSE = new Color('#f472b6');
const PRODUCT_ACCENT = new Color('#82b4ff');
const PRISM_LIGHT = new Color();
const WORK_COLOR = new Color();

function LollipopRig({ onReady }: { onReady?: () => void }) {
  const groupRef = useRef<Group | null>(null);
  const rimLightRef = useRef<DirectionalLight | null>(null);
  const underRimLightRef = useRef<DirectionalLight | null>(null);
  const pointerLightRef = useRef<PointLight | null>(null);
  const readyNotifiedRef = useRef(false);
  const elapsedRef = useRef(0);
  const lastAccentHexRef = useRef('#82B4FF');

  const tiltRef = useRef({ x: 0, y: 0 });
  const lightPosRef = useRef({ x: 2.2, y: 1.5 });

  const crystalGeometry = useMemo(() => createCrystalGeometry(), []);
  const edgesGeometry = useMemo(
    () => createCrystalEdgesGeometry(crystalGeometry),
    [crystalGeometry],
  );

  useEffect(() => {
    return () => {
      crystalGeometry.dispose();
      edgesGeometry.dispose();
    };
  }, [crystalGeometry, edgesGeometry]);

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
    lollipopState.posX = MathUtils.damp(lollipopState.posX, lollipopTarget.posX, k, delta);
    lollipopState.posY = MathUtils.damp(lollipopState.posY, lollipopTarget.posY, k, delta);
    lollipopState.posZ = MathUtils.damp(lollipopState.posZ, lollipopTarget.posZ, k, delta);
    lollipopState.rotX = MathUtils.damp(lollipopState.rotX, lollipopTarget.rotX, k, delta);
    lollipopState.rotY = MathUtils.damp(lollipopState.rotY, lollipopTarget.rotY, k, delta);
    lollipopState.rotZ = MathUtils.damp(lollipopState.rotZ, lollipopTarget.rotZ, k, delta);
    lollipopState.scale = MathUtils.damp(lollipopState.scale, lollipopTarget.scale, k, delta);
    lollipopState.glassOpacity = MathUtils.damp(
      lollipopState.glassOpacity,
      lollipopTarget.glassOpacity,
      k,
      delta,
    );
    lollipopState.wireOpacity = MathUtils.damp(
      lollipopState.wireOpacity,
      lollipopTarget.wireOpacity,
      k,
      delta,
    );
    lollipopState.blueMix = MathUtils.damp(
      lollipopState.blueMix,
      lollipopTarget.blueMix,
      k,
      delta,
    );
    lollipopState.accentMix = MathUtils.damp(
      lollipopState.accentMix,
      lollipopTarget.accentMix,
      k,
      delta,
    );
    lollipopState.accentHex = lollipopTarget.accentHex;
    lollipopState.prismMix = MathUtils.damp(
      lollipopState.prismMix,
      lollipopTarget.prismMix,
      k,
      delta,
    );
    lollipopState.scanlineOpacity = MathUtils.damp(
      lollipopState.scanlineOpacity,
      lollipopTarget.scanlineOpacity,
      k,
      delta,
    );
    lollipopState.scanlineProgress = MathUtils.damp(
      lollipopState.scanlineProgress,
      lollipopTarget.scanlineProgress,
      k,
      delta,
    );
    lollipopState.introOpacity = MathUtils.damp(
      lollipopState.introOpacity,
      lollipopTarget.introOpacity,
      k,
      delta,
    );
    lollipopState.introScale = MathUtils.damp(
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

    tiltRef.current.x = MathUtils.damp(tiltRef.current.x, targetTiltX, 6.5, delta);
    tiltRef.current.y = MathUtils.damp(tiltRef.current.y, targetTiltY, 6.5, delta);

    // Restrained zero-G additive idle motion across all visible beats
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

    // Dynamic chameleon rim tint: Studio Rose Pink (#F472B6) <-> active product accent (#82B4FF)
    const accent = MathUtils.clamp(lollipopState.accentMix, 0, 1);
    const prism = MathUtils.clamp(lollipopState.prismMix, 0, 1);
    if (lollipopState.accentHex !== lastAccentHexRef.current) {
      lastAccentHexRef.current = lollipopState.accentHex;
      PRODUCT_ACCENT.set(lollipopState.accentHex || '#82B4FF');
    }

    const hue = (elapsedRef.current * 0.09) % 1;
    PRISM_LIGHT.setHSL(hue, 0.45, 0.78);

    WORK_COLOR.copy(STUDIO_ROSE)
      .lerp(PRODUCT_ACCENT, accent)
      .lerp(PRISM_LIGHT, prism * 0.85);

    const rim = rimLightRef.current;
    if (rim) {
      rim.color.copy(WORK_COLOR);
      rim.intensity = 4.2 + accent * 0.65 + prism * 0.4;
    }

    const underRim = underRimLightRef.current;
    if (underRim) {
      underRim.color.copy(WORK_COLOR);
      underRim.intensity = 3.1 + accent * 0.55 + prism * 0.3;
    }

    const pLight = pointerLightRef.current;
    if (pLight) {
      const lx = lollipopState.posX + (pointerState.active ? pointerState.x * 2.4 : 1.5);
      const ly = lollipopState.posY + (pointerState.active ? pointerState.y * 2.0 : 1.3);
      lightPosRef.current.x = MathUtils.damp(lightPosRef.current.x, lx, 5.5, delta);
      lightPosRef.current.y = MathUtils.damp(lightPosRef.current.y, ly, 5.5, delta);
      pLight.position.set(lightPosRef.current.x, lightPosRef.current.y, 2.8);
      pLight.intensity = 3.8 + accent * 1.4 + prism * 1.2;

      WORK_COLOR.copy(MONO_KEY)
        .lerp(PRODUCT_ACCENT, accent)
        .lerp(PRISM_LIGHT, prism * 0.85);
      pLight.color.copy(WORK_COLOR);
    }
  });

  return (
    <>
      <ambientLight intensity={0.18} color="#e4e4e7" />
      <directionalLight position={[4.5, 5.5, 4.5]} intensity={2.35} color="#ffffff" />
      <directionalLight
        ref={rimLightRef}
        position={[-4.8, -1.6, 2.8]}
        intensity={4.2}
        color="#f472b6"
      />
      <directionalLight
        ref={underRimLightRef}
        position={[4.2, -3.4, 2.2]}
        intensity={3.1}
        color="#f472b6"
      />
      <pointLight
        ref={pointerLightRef}
        position={[2.2, 1.5, 2.8]}
        intensity={3.8}
        distance={10}
        decay={2}
        color="#f4f4f5"
      />
      <StudioEnv />

      <group ref={groupRef}>
        <WireframeSkeleton edgesGeometry={edgesGeometry} />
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
        gl.toneMapping = ACESFilmicToneMapping;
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
