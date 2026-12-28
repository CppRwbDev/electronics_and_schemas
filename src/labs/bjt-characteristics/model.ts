// MP42 static characteristics (common-emitter, magnitudes).
// The PDF stand uses a p-n-p germanium transistor; we compute with the
// npn-equivalent model and show magnitudes. beta is adjustable (≈30 assumed).

import { bjtCurrents, MP42, type BjtParams } from '../../engines/physics/bjt';

export function mp42WithBeta(beta: number): BjtParams {
  return { ...MP42, betaF: Math.min(Math.max(beta, 1), 500) };
}

export const MP42_BETA_DEFAULT = 30;
export const INPUT_UCE_PRESETS = [4, 6, 10];
export const OUTPUT_IB_PRESETS_UA = [100, 150, 200];

export interface InputMeasurement {
  kind: 'input';
  uce: number; // |Uce|, V
  ube: number; // |Ube|, V
  ib: number; // A
}

export interface OutputMeasurement {
  kind: 'output';
  ibTarget: number; // A
  uce: number; // |Uce|, V
  ube: number; // solved |Ube|, V
  ib: number; // actual |Ib|, A
  ic: number; // |Ic|, A
}

export type BjtCharMeasurement = InputMeasurement | OutputMeasurement;

export function inputPoint(p: BjtParams, ube: number, uce: number) {
  const c = bjtCurrents(ube, ube - uce, p);
  return { ube, uce, ib: Math.abs(c.ib), ic: Math.abs(c.ic), vbe: ube, vbc: ube - uce };
}

// Solve |Ube| so that |Ib| equals the target at fixed |Uce|.
export function solveUbeForIb(p: BjtParams, ibTargetA: number, uce: number): number {
  let lo = 0.02;
  let hi = 0.8;
  const f = (ube: number) => Math.abs(bjtCurrents(ube, ube - uce, p).ib) - ibTargetA;
  if (f(lo) > 0) return lo;
  if (f(hi) < 0) return hi;
  for (let k = 0; k < 60; k += 1) {
    const mid = (lo + hi) / 2;
    if (f(mid) > 0) hi = mid; else lo = mid;
  }
  return (lo + hi) / 2;
}

export function outputPoint(p: BjtParams, ibTargetA: number, uce: number) {
  const ube = solveUbeForIb(p, ibTargetA, uce);
  const pt = inputPoint(p, ube, uce);
  return { ube, uce, ib: pt.ib, ic: pt.ic };
}

export function effectiveBeta(ibA: number, icA: number): number {
  return ibA > 1e-12 ? icA / ibA : NaN;
}

// Chart series helpers: input family x=mV, y=µA; output family x=V, y=mA.
export function inputSeries(points: InputMeasurement[]): Array<{ name: string; points: Array<{ x: number; y: number }> }> {
  const byUce = new Map<number, Array<{ x: number; y: number }>>();
  for (const m of points) {
    const arr = byUce.get(m.uce) ?? [];
    arr.push({ x: m.ube * 1000, y: m.ib * 1e6 });
    byUce.set(m.uce, arr);
  }
  return [...byUce.entries()].map(([uce, pts]) => ({
    name: `Uce=${uce} V`,
    points: pts.sort((a, b) => a.x - b.x),
  }));
}

export function outputSeries(points: OutputMeasurement[]): Array<{ name: string; points: Array<{ x: number; y: number }> }> {
  const byIb = new Map<number, Array<{ x: number; y: number }>>();
  for (const m of points) {
    const key = Math.round(m.ibTarget * 1e6);
    const arr = byIb.get(key) ?? [];
    arr.push({ x: m.uce, y: m.ic * 1000 });
    byIb.set(key, arr);
  }
  return [...byIb.entries()].map(([key, pts]) => ({
    name: `Ib=${key} µA`,
    points: pts.sort((a, b) => a.x - b.x),
  }));
}
