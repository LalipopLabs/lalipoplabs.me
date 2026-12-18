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
  accentMix: number;
  scanlineOpacity: number;
  scanlineProgress: number;
  introOpacity: number;
  introScale: number;
}

export const LOLLIPOP_DEFAULTS: Readonly<LollipopState> = {
  posX: 1.85,
  posY: -0.06,
  posZ: 0,
  rotX: 0.08,
  rotY: -0.34,
  rotZ: 0.04,
  scale: 1,
  glassOpacity: 1,
  wireOpacity: 0.34,
  accentMix: 0,
  scanlineOpacity: 0.22,
  scanlineProgress: 0.35,
  introOpacity: 1,
  introScale: 1,
};

export const lollipopState: LollipopState = { ...LOLLIPOP_DEFAULTS };

export const pointerState = {
  x: 0,
  y: 0,
  active: false,
};

export function resetLollipopState(): void {
  Object.assign(lollipopState, LOLLIPOP_DEFAULTS);
}
