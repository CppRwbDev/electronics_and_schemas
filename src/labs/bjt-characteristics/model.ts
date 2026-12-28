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
// Exercise II (common collector / emitter follower): input Ib=f(Ubk) at
// |Uek|=4/6/10 V, output Ie=f(Uek) at Ib=150/200 µA (per PDF).
export const CC_INPUT_UCE_PRESETS = [4, 6, 10];
export const CC_OUTPUT_IB_PRESETS_UA = [150, 200];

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

// ---- Common collector (UK / emitter follower), exercise II ----
// Collector is the common terminal: input voltage is |U_BK| = |vbc|,
// the family parameter is |U_EK| = |vce| (magnitudes, p-n-p shown positive).

export interface CcInputMeasurement {
  kind: 'ccInput';
  uek: number; // |U_EK| = |Uce|, V
  ubk: number; // |U_BK| = |Ubc|, V
  ube: number; // solved |Ube|, V
  ib: number; // A
  ic: number; // A
}

export interface CcOutputMeasurement {
  kind: 'ccOutput';
  ibTarget: number; // A
  uek: number; // |U_EK| = |Uce|, V
  ube: number;
  ib: number;
  ie: number; // |Ie| ≈ |Ib|+|Ic|, A
}

// In the active region |vbc| = vce - vbe, so vbe = uek - ubk.
export function ccInputPoint(p: BjtParams, ubkV: number, uekV: number) {
  const ube = uekV - ubkV;
  if (ube <= 0.005) return { ube: Math.max(ube, 0), uek: uekV, ubk: ubkV, ib: 0, ic: 0 };
  const c = bjtCurrents(ube, ube - uekV, p);
  return { ube, uek: uekV, ubk: ubkV, ib: Math.abs(c.ib), ic: Math.abs(c.ic) };
}

export function ccOutputPoint(p: BjtParams, ibTargetA: number, uekV: number) {
  const ube = solveUbeForIb(p, ibTargetA, uekV);
  const pt = inputPoint(p, ube, uekV);
  return { ube, uek: uekV, ib: pt.ib, ie: pt.ib + pt.ic };
}

export function ccInputSeries(points: CcInputMeasurement[]): Array<{ name: string; points: Array<{ x: number; y: number }> }> {
  const byUek = new Map<number, Array<{ x: number; y: number }>>();
  for (const m of points) {
    const arr = byUek.get(m.uek) ?? [];
    arr.push({ x: m.ubk * 1000, y: m.ib * 1e6 });
    byUek.set(m.uek, arr);
  }
  return [...byUek.entries()].map(([uek, pts]) => ({
    name: `Uek=${uek} V`,
    points: pts.sort((a, b) => a.x - b.x),
  }));
}

export function ccOutputSeries(points: CcOutputMeasurement[]): Array<{ name: string; points: Array<{ x: number; y: number }> }> {
  const byIb = new Map<number, Array<{ x: number; y: number }>>();
  for (const m of points) {
    const key = Math.round(m.ibTarget * 1e6);
    const arr = byIb.get(key) ?? [];
    arr.push({ x: m.uek, y: m.ie * 1e3 });
    byIb.set(key, arr);
  }
  return [...byIb.entries()].map(([key, pts]) => ({
    name: `Ib=${key} µA`,
    points: pts.sort((a, b) => a.x - b.x),
  }));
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
