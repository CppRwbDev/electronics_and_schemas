import { THERMAL_VOLTAGE, solveSeriesDiode, shockleyCurrent, type ShockleyDiode } from '../../engines/physics/diode';
import type { DutOrientation } from '../../engines/circuit/dutSocket';

export interface PnDiodeModel {
  id: string;
  labelKey: string;
  diode: ShockleyDiode;
  assumption: string;
}

// Is/n/Rs values are assumptions: the PDF gives only the diode equation
// I = I0*(exp(eU/kT) - 1) and asks students to measure real diodes.
export const PN_DIODE_MODELS: PnDiodeModel[] = [
  {
    id: 'si',
    labelKey: 'pn.si',
    diode: { isA: 5e-9, n: 1.9, seriesResistanceOhm: 0.1 },
    assumption: 'Si 1N4007: Is=5 nA, n=1.9, Rs=0.1 Ω (taxmin — datasheet bo‘yicha)',
  },
  {
    id: 'ge',
    labelKey: 'pn.ge',
    diode: { isA: 1e-6, n: 1.4, seriesResistanceOhm: 10 },
    assumption: 'Ge 1N34A: Is=1 µA, n=1.4, Rs=10 Ω (taxmin — datasheet bo‘yicha)',
  },
];

export const PN_MAX_CURRENT_A = 0.2;
export const PN_MIN_REOSTAT_OHM = 1;

export interface PnOperatingPoint {
  connected: boolean;
  orientation: DutOrientation;
  current: number;
  diodeVoltage: number;
  overcurrent: boolean;
}

export function pnOperatingPoint(
  model: PnDiodeModel,
  orientation: DutOrientation,
  sourceVoltage: number,
  reostatOhm: number,
): PnOperatingPoint {
  const connected = orientation === 'forward' || orientation === 'reverse';
  if (!connected) {
    return { connected, orientation, current: 0, diodeVoltage: 0, overcurrent: false };
  }
  const vs = Math.max(sourceVoltage, 0);
  const signed = orientation === 'forward' ? vs : -vs;
  const rs = Math.max(reostatOhm, PN_MIN_REOSTAT_OHM);
  const sol = solveSeriesDiode(signed, rs, model.diode);
  return {
    connected,
    orientation,
    current: sol.current,
    diodeVoltage: sol.terminalVoltage,
    overcurrent: Math.abs(sol.current) > PN_MAX_CURRENT_A,
  };
}

// Rectification coefficient K = |I_forward| / |I_reverse| at |U| = u
// (junction voltage, PDF: R=U/I and K at matched forward/reverse voltage).
export function rectificationCoefficient(model: PnDiodeModel, u: number): number {
  if (u <= 0) return NaN;
  const ifwd = shockleyCurrent(u, model.diode);
  const irev = Math.abs(shockleyCurrent(-u, model.diode));
  if (irev <= 0 || !Number.isFinite(irev)) return NaN;
  return Math.abs(ifwd) / irev;
}

export function dynamicResistance(u: number, i: number): number {
  return Math.abs(i) > 1e-12 ? Math.abs(u / i) : NaN;
}

// VAX points are terminal voltage Vt = Vj + I·Rs vs current I (mA).
// Current-parameterized so the bulk resistance shows as the linear part.
export function vaxForwardPoints(model: PnDiodeModel, iMax = PN_MAX_CURRENT_A * 1.5, points = 80): Array<{ x: number; y: number }> {
  const pts: Array<{ x: number; y: number }> = [{ x: 0, y: 0 }];
  const vt = model.diode.n * THERMAL_VOLTAGE;
  for (let k = 1; k <= points; k += 1) {
    const i = (iMax * k) / points;
    const vj = vt * Math.log(i / model.diode.isA + 1);
    pts.push({ x: vj + i * model.diode.seriesResistanceOhm, y: i * 1000 });
  }
  return pts;
}

export function vaxReversePoints(model: PnDiodeModel, vMax = -20, step = 1): Array<{ x: number; y: number }> {
  const pts: Array<{ x: number; y: number }> = [];
  for (let v = 0; v >= vMax; v -= step) {
    const i = shockleyCurrent(v, model.diode);
    pts.push({ x: v + i * model.diode.seriesResistanceOhm, y: i * 1e6 });
  }
  return pts;
}
