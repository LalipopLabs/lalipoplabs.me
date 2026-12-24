import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ACESFilmicToneMapping,
  Color,
  MathUtils,
  type AmbientLight,
  type DirectionalLight,
  type Group,
  type PerspectiveCamera,
  type PointLight,
} from 'three';
import {
  lollipopRenderState,
  lollipopState,
  lollipopTarget,
  pointerState,
  subscribeLollipopRenderState,
} from '../lib/lollipopState';
import { CandyLollipop } from './CandyLollipop';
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
const SOFT_ROSE_BOUNCE = new Color('#fbcfe8');
const GALLERY_AMBIENT = new Color('#f8fafc');
const DARK_AMBIENT = new Color('#e4e4e7');
const PRODUCT_ACCENT = new Color('#82b4ff');
const PRISM_LIGHT = new Color();
const WORK_COLOR = new Color();
const DARK_RIM_COLOR = new Color();

function LollipopRig({
  active,
  onReady,
}: {
  active: boolean;
  onReady?: () => void;
}) {
  const { invalidate } = useThree();
  const groupRef = useRef<Group | null>(null);
  const ambientLightRef = useRef<AmbientLight | null>(null);
  const keyLightRef = useRef<DirectionalLight | null>(null);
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

  // When paused (offscreen past wipe or hidden tab), hide & request one clean clear frame
  useEffect(() => {
    if (!active && groupRef.current && !lollipopRenderState.inRange) {
      groupRef.current.visible = false;
      invalidate();
    } else if (active) {
      invalidate();
    }
  }, [active, invalidate]);

  useFrame(({ camera }, rawDelta) => {
    if (!readyNotifiedRef.current) {
      readyNotifiedRef.current = true;
      onReady?.();
    }

    if (!active || (typeof document !== 'undefined' && document.hidden)) {
      if (groupRef.current && !lollipopRenderState.inRange) {
        groupRef.current.visible = false;
      }
      return;
    }

    const delta = Math.min(rawDelta, 0.05);
    elapsedRef.current += delta;

    const wipeActive = lollipopTarget.wipeActive;

    // Exact perspective frustum X computation during the #rules mask wipe (zero drift/lag)
    let targetWorldX = lollipopTarget.posX;
    if (wipeActive) {
      const perspCam = camera as PerspectiveCamera;
      const fovRad = MathUtils.degToRad(perspCam.fov);
      const dist = Math.abs(perspCam.position.z - lollipopTarget.posZ);
      const visibleWidth = 2 * Math.tan(fovRad * 0.5) * dist * perspCam.aspect;
      targetWorldX = (lollipopTarget.wipeScreenX - 0.5) * visibleWidth;
    }

    lollipopState.wipeActive = wipeActive;
    lollipopState.wipeProgress = lollipopTarget.wipeProgress;
    lollipopState.wipeScreenX = lollipopTarget.wipeScreenX;
    lollipopState.accentHex = lollipopTarget.accentHex;

    if (wipeActive) {
      // Zero damping during the horizontal swipe so the stick stays pixel-locked to --wipe-x
      lollipopState.posX = targetWorldX;
      lollipopState.posY = lollipopTarget.posY;
      lollipopState.posZ = lollipopTarget.posZ;
      lollipopState.rotX = lollipopTarget.rotX;
      lollipopState.rotY = lollipopTarget.rotY;
      lollipopState.rotZ = lollipopTarget.rotZ;
      lollipopState.scale = lollipopTarget.scale;
      lollipopState.glassOpacity = lollipopTarget.glassOpacity;
      lollipopState.wireOpacity = lollipopTarget.wireOpacity;
      lollipopState.candyMix = lollipopTarget.candyMix;
      lollipopState.blueMix = lollipopTarget.blueMix;
      lollipopState.accentMix = lollipopTarget.accentMix;
      lollipopState.prismMix = lollipopTarget.prismMix;
      lollipopState.scanlineOpacity = lollipopTarget.scanlineOpacity;
      lollipopState.scanlineProgress = lollipopTarget.scanlineProgress;
      lollipopState.introOpacity = lollipopTarget.introOpacity;
      lollipopState.introScale = lollipopTarget.introScale;
      tiltRef.current.x = 0;
      tiltRef.current.y = 0;
    } else {
      // Smoothly damp live render state toward deterministic scroll target outside the wipe pin
      const k = 10;
      lollipopState.posX = MathUtils.damp(lollipopState.posX, targetWorldX, k, delta);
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
      lollipopState.candyMix = MathUtils.damp(
        lollipopState.candyMix,
        lollipopTarget.candyMix,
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
    }

    const group = groupRef.current;
    if (!group) return;

    const maxVis =
      Math.max(
        lollipopState.glassOpacity,
        lollipopState.wireOpacity,
        lollipopState.scanlineOpacity,
        lollipopState.candyMix,
      ) * lollipopState.introOpacity;
    const isVisible = maxVis > 0.008;
    group.visible = isVisible;
    if (!isVisible) return;

    const elapsed = elapsedRef.current;
    const s = lollipopState.scale * lollipopState.introScale;

    if (wipeActive) {
      // Strictly plumb vertical stick on the reveal seam during the horizontal wipe
      group.position.set(lollipopState.posX, lollipopState.posY, lollipopState.posZ);
      group.rotation.set(0, lollipopState.rotY, 0);
      group.scale.set(s, s, s);
    } else {
      const targetTiltX = pointerState.active ? -pointerState.y * 0.14 : 0;
      const targetTiltY = pointerState.active ? pointerState.x * 0.22 : 0;

      tiltRef.current.x = MathUtils.damp(tiltRef.current.x, targetTiltX, 6.5, delta);
      tiltRef.current.y = MathUtils.damp(tiltRef.current.y, targetTiltY, 6.5, delta);

      // Restrained zero-G additive idle motion across all resting beats (including Rules park)
      const idleScale = lollipopState.candyMix > 0.5 ? 0.85 : 1.0;
      const idleRotY = Math.sin(elapsed * 0.42) * 0.14 * idleScale;
      const idlePosY = Math.sin(elapsed * 0.72) * 0.045 * idleScale;
      const idleRotX = Math.sin(elapsed * 0.36) * 0.025 * idleScale;
      const idleRotZ = Math.cos(elapsed * 0.29) * 0.02 * idleScale;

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
    }

    // 60fps Adaptive Lighting (zero PMREM re-bake):
    // Obsidian dark mode (candyMix=0) <-> Bright gallery candy glass (candyMix=1)
    const candy = MathUtils.clamp(lollipopState.candyMix, 0, 1);
    const accent = MathUtils.clamp(lollipopState.accentMix, 0, 1);
    const prism = MathUtils.clamp(lollipopState.prismMix, 0, 1);
    if (lollipopState.accentHex !== lastAccentHexRef.current) {
      lastAccentHexRef.current = lollipopState.accentHex;
      PRODUCT_ACCENT.set(lollipopState.accentHex || '#82B4FF');
    }

    const hue = (elapsedRef.current * 0.09) % 1;
    PRISM_LIGHT.setHSL(hue, 0.45, 0.78);

    DARK_RIM_COLOR.copy(STUDIO_ROSE)
      .lerp(PRODUCT_ACCENT, accent)
      .lerp(PRISM_LIGHT, prism * 0.85);

    const ambient = ambientLightRef.current;
    if (ambient) {
      ambient.intensity = MathUtils.lerp(0.18, 0.34, candy);
      ambient.color.copy(DARK_AMBIENT).lerp(GALLERY_AMBIENT, candy);
    }

    const key = keyLightRef.current;
    if (key) {
      key.intensity = MathUtils.lerp(2.35, 3.1, candy);
    }

    const rim = rimLightRef.current;
    if (rim) {
      rim.color.copy(DARK_RIM_COLOR).lerp(STUDIO_ROSE, candy);
      rim.intensity = MathUtils.lerp(4.2 + accent * 0.65 + prism * 0.4, 2.2, candy);
    }

    const underRim = underRimLightRef.current;
    if (underRim) {
      underRim.color.copy(DARK_RIM_COLOR).lerp(SOFT_ROSE_BOUNCE, candy);
      underRim.intensity = MathUtils.lerp(3.1 + accent * 0.55 + prism * 0.3, 1.3, candy);
    }

    const pLight = pointerLightRef.current;
    if (pLight) {
      const lx = lollipopState.posX + (pointerState.active ? pointerState.x * 2.4 : 1.5);
      const ly = lollipopState.posY + (pointerState.active ? pointerState.y * 2.0 : 1.3);
      lightPosRef.current.x = MathUtils.damp(lightPosRef.current.x, lx, 5.5, delta);
      lightPosRef.current.y = MathUtils.damp(lightPosRef.current.y, ly, 5.5, delta);
      pLight.position.set(lightPosRef.current.x, lightPosRef.current.y, 2.8);

      const darkPIntensity = 3.8 + accent * 1.4 + prism * 1.2;
      pLight.intensity = MathUtils.lerp(darkPIntensity, 1.75, candy);

      WORK_COLOR.copy(MONO_KEY)
        .lerp(PRODUCT_ACCENT, accent)
        .lerp(PRISM_LIGHT, prism * 0.85)
        .lerp(MONO_KEY, candy);
      pLight.color.copy(WORK_COLOR);
    }
  });

  return (
    <>
      <ambientLight ref={ambientLightRef} intensity={0.18} color="#e4e4e7" />
      <directionalLight
        ref={keyLightRef}
        position={[4.5, 5.5, 4.5]}
        intensity={2.35}
        color="#ffffff"
      />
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
        <CandyLollipop />
      </group>
    </>
  );
}

export function LollipopScene({ onReady, onContextLost }: LollipopSceneProps) {
  const cleanupRef = useRef<(() => void) | null>(null);
  const [inRange, setInRange] = useState(() => lollipopRenderState.inRange);
  const [tabVisible, setTabVisible] = useState(() =>
    typeof document === 'undefined' ? true : !document.hidden,
  );

  useEffect(() => {
    const unsub = subscribeLollipopRenderState(() => {
      setInRange(lollipopRenderState.inRange);
    });
    const onVisibilityChange = () => {
      setTabVisible(!document.hidden);
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      unsub();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      cleanupRef.current?.();
    };
  }, []);

  const active = inRange && tabVisible;

  return (
    <Canvas
      frameloop={active ? 'always' : 'demand'}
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
      <LollipopRig active={active} onReady={onReady} />
    </Canvas>
  );
}
