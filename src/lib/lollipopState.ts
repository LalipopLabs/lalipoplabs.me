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

export function snapLollipopToTarget(): void {
  Object.assign(lollipopState, lollipopTarget);
}

export function resetLollipopState(): void {
  Object.assign(lollipopTarget, LOLLIPOP_DEFAULTS);
  Object.assign(lollipopState, LOLLIPOP_DEFAULTS);
}
