export interface LollipopState {
  posX: number;
  posY: number;
  posZ: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  scale: number;
  glassOpacity: number;
  wireOpacity: number;
  candyMix: number;
  wipeProgress: number;
  wipeActive: boolean;
  wipeScreenX: number;
  blueMix: number;
  accentMix: number;
  accentHex: string;
  prismMix: number;
  scanlineOpacity: number;
  scanlineProgress: number;
  introOpacity: number;
  introScale: number;
}

export const LOLLIPOP_DEFAULTS: Readonly<LollipopState> = {
  posX: 1.75,
  posY: -0.05,
  posZ: 0,
  rotX: 0.08,
  rotY: -0.22,
  rotZ: 0.03,
  scale: 1,
  glassOpacity: 1,
  wireOpacity: 0.4,
  candyMix: 0,
  wipeProgress: 0,
  wipeActive: false,
  wipeScreenX: 0.04,
  blueMix: 0,
  accentMix: 0,
  accentHex: '#82B4FF',
  prismMix: 0,
  scanlineOpacity: 0.2,
  scanlineProgress: 0.35,
  introOpacity: 1,
  introScale: 1,
};

export const lollipopTarget: LollipopState = { ...LOLLIPOP_DEFAULTS };
export const lollipopState: LollipopState = { ...LOLLIPOP_DEFAULTS };

export const pointerState = {
  x: 0,
  y: 0,
  active: false,
};

export type SiteTheme = 'dark' | 'light';

/**
 * Shared global theme sync state.
 * `scrollChoreography.ts` drives `theme` as the single source of truth on the homepage;
 * `nav.ts` reads it silently for `data-nav-theme` without altering navbar visibility.
 */
export const wipeNavState = {
  theme: 'dark' as SiteTheme,
  pinActive: false,
  wipeProgress: 0,
};

type WipeNavListener = () => void;
const wipeNavListeners = new Set<WipeNavListener>();

export function subscribeWipeNav(listener: WipeNavListener): () => void {
  wipeNavListeners.add(listener);
  return () => {
    wipeNavListeners.delete(listener);
  };
}

export function notifyWipeNav(): void {
  for (const listener of wipeNavListeners) {
    listener();
  }
}

/**
 * Shared render-loop gating state for the Three.js WebGL scene.
 * Lets scroll choreography pause the requestAnimationFrame loop completely
 * when the lollipop has exited past the #rules wipe (or on mobile / hidden tab).
 */
export const lollipopRenderState = {
  inRange: true,
};

type RenderStateListener = () => void;
const renderStateListeners = new Set<RenderStateListener>();

export function subscribeLollipopRenderState(listener: RenderStateListener): () => void {
  renderStateListeners.add(listener);
  return () => {
    renderStateListeners.delete(listener);
  };
}

export function setLollipopRenderInRange(inRange: boolean): void {
  if (lollipopRenderState.inRange === inRange) return;
  lollipopRenderState.inRange = inRange;
  for (const listener of renderStateListeners) {
    listener();
  }
}

export function snapLollipopToTarget(): void {
  Object.assign(lollipopState, lollipopTarget);
}

export function resetLollipopState(): void {
  Object.assign(lollipopTarget, LOLLIPOP_DEFAULTS);
  Object.assign(lollipopState, LOLLIPOP_DEFAULTS);
  lollipopRenderState.inRange = true;
  for (const listener of renderStateListeners) {
    listener();
  }
  wipeNavState.theme = 'dark';
  wipeNavState.pinActive = false;
  wipeNavState.wipeProgress = 0;
  notifyWipeNav();
}
