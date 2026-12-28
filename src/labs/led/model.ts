export interface LedModel {
  id: string;
  labelKey: string;
  color: string;
  points: Array<[number, number]>; // [U, V] -> [I, mA]
}

const GREEN: Array<[number, number]> = [
  [0, 0], [0.5, 0], [1.0, 0], [1.5, 0], [1.84, 0.5], [2.12, 5], [2.30, 10],
  [2.43, 15], [2.57, 20], [2.67, 25], [2.78, 30],
];
const YELLOW: Array<[number, number]> = [
  [0, 0], [0.5, 0], [1.0, 0], [1.5, 0], [1.75, 0.5], [1.88, 5], [1.97, 10],
  [2.03, 15], [2.10, 20], [2.17, 25], [2.22, 30],
];
const RED: Array<[number, number]> = [
  [0, 0], [0.5, 0], [1.0, 0], [1.40, 0.5], [1.56, 5], [1.60, 10], [1.61, 15],
  [1.63, 20], [1.64, 25], [1.66, 30],
];
const IR: Array<[number, number]> = [
  [0, 0], [0.5, 0], [1.0, 0], [1.03, 0.5], [1.10, 5], [1.13, 10], [1.15, 15],
  [1.16, 20], [1.18, 25], [1.19, 30],
];

export const LED_MODELS: LedModel[] = [
  { id: 'green', labelKey: 'led.green', color: '#2e7d32', points: GREEN },
  { id: 'yellow', labelKey: 'led.yellow', color: '#f9a825', points: YELLOW },
  { id: 'red', labelKey: 'led.red', color: '#c62828', points: RED },
  { id: 'ir', labelKey: 'led.ir', color: '#6a1b9a', points: IR },
];

export const LED_SERIES_RESISTANCE_OHM = 100;
export const LED_MAX_CURRENT_A = 0.03;
const OVERCURRENT_EPSILON_A = 1e-12;
const REVERSE_RESISTANCE_OHM = 1_000_000_000;

function interp(xs: number[], ys: number[], x: number): number {
  if (x <= xs[0]) return ys[0];
  for (let i = 1; i < xs.length; i += 1) {
    if (x <= xs[i]) {
      const t = (x - xs[i - 1]) / (xs[i] - xs[i - 1]);
      return ys[i - 1] + t * (ys[i] - ys[i - 1]);
    }
  }
  const i = xs.length - 1;
  const slope = (ys[i] - ys[i - 1]) / (xs[i] - xs[i - 1]);
  return ys[i] + (x - xs[i]) * slope;
}

export function ledOverLimit(currentA: number): boolean {
  return currentA > LED_MAX_CURRENT_A + OVERCURRENT_EPSILON_A;
}

export function ledCurrentAtVoltage(led: LedModel, voltage: number): number {
  if (voltage < 0) return voltage / REVERSE_RESISTANCE_OHM;
  const xs = led.points.map((p) => p[0]);
  const ys = led.points.map((p) => p[1]);
  return interp(xs, ys, voltage) / 1000;
}

export function ledVoltageAtCurrentMa(led: LedModel, currentMa: number): number {
  const pts = led.points.filter((p) => p[1] > 0).map((p) => [p[1], p[0]] as [number, number]);
  const xs = [0, ...pts.map((p) => p[0])];
  const ys = [0, ...pts.map((p) => p[1])];
  if (currentMa <= 0) return 0;
  return interp(xs, ys, currentMa);
}

export interface LedOperatingPoint {
  connected: boolean;
  orientation: 'forward' | 'reverse' | 'open' | 'short';
  current: number;
  diodeVoltage: number;
  overcurrent: boolean;
}

export function ledOperatingPoint(
  led: LedModel,
  orientation: LedOperatingPoint['orientation'],
  sourceVoltage: number,
  seriesResistanceOhm = LED_SERIES_RESISTANCE_OHM,
): LedOperatingPoint {
  const connected = orientation === 'forward' || orientation === 'reverse';
  if (!connected) {
    return { connected, orientation, current: 0, diodeVoltage: 0, overcurrent: false };
  }
  const rs = Math.max(seriesResistanceOhm, 0.1);
  const vs = Math.max(sourceVoltage, 0);
  if (orientation === 'reverse') {
    const current = -vs / (rs + REVERSE_RESISTANCE_OHM);
    return { connected, orientation, current, diodeVoltage: -vs, overcurrent: false };
  }
  let lo = 0;
  let hi = Math.max(vs / rs, 0.001);
  const f = (i: number) => i * rs + ledVoltageAtCurrentMa(led, i * 1000) - vs;
  if (f(hi) < 0) hi = vs / Math.max(rs, 1e-6);
  for (let k = 0; k < 80; k += 1) {
    const mid = (lo + hi) / 2;
    if (f(mid) > 0) hi = mid;
    else lo = mid;
  }
  const current = (lo + hi) / 2;
  const diodeVoltage = ledVoltageAtCurrentMa(led, current * 1000);
  return { connected, orientation, current, diodeVoltage, overcurrent: current > LED_MAX_CURRENT_A + OVERCURRENT_EPSILON_A };
}
