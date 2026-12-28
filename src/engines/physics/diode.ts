export const THERMAL_VOLTAGE = 0.025852;

export interface ShockleyDiode {
  isA: number;
  n: number;
  seriesResistanceOhm: number;
}

export function shockleyCurrent(voltage: number, diode: ShockleyDiode): number {
  const vt = diode.n * THERMAL_VOLTAGE;
  const arg = Math.max(-100, Math.min(80, voltage / vt));
  return diode.isA * (Math.exp(arg) - 1);
}

function currentForJunctionVoltage(vj: number, diode: ShockleyDiode): number {
  return shockleyCurrent(vj, diode);
}

export interface SeriesDiodeSolution {
  current: number;
  junctionVoltage: number;
  terminalVoltage: number;
}

export function solveSeriesDiode(
  sourceVoltage: number,
  seriesResistanceOhm: number,
  diode: ShockleyDiode,
): SeriesDiodeSolution {
  const bulk = Math.max(diode.seriesResistanceOhm, 0);
  const rs = Math.max(seriesResistanceOhm, 0) + bulk;
  const lo = -1.0;
  const hi = Math.max(sourceVoltage, 1.0);
  const f = (vd: number) => currentForJunctionVoltage(vd, diode) * rs + vd - sourceVoltage;
  let a = lo;
  let b = hi;
  let fa = f(a);
  let fb = f(b);
  if (!Number.isFinite(fa) || !Number.isFinite(fb) || fa * fb > 0) {
    const vd = sourceVoltage / (1 + rs * 1e-6);
    const current = currentForJunctionVoltage(vd, diode);
    return { current, junctionVoltage: vd, terminalVoltage: vd + current * bulk };
  }
  for (let i = 0; i < 80; i += 1) {
    const mid = (a + b) / 2;
    const fm = f(mid);
    if (fa * fm <= 0) {
      b = mid;
      fb = fm;
    } else {
      a = mid;
      fa = fm;
    }
  }
  const vd = (a + b) / 2;
  const current = currentForJunctionVoltage(vd, diode);
  return { current, junctionVoltage: vd, terminalVoltage: vd + current * bulk };
}
