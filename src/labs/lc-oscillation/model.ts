// Damped series LC contour model.
// Inductance model provenance: the PDF gives only a qualitative explanation
// (coil-core permeability depends on field strength, hence on current), no
// L(i) formula. We therefore use a heuristic saturation model — inductance
// falls with the decaying amplitude envelope — and its constants
// (L_nom=500 H, depth=0.28, A_sat=0.3 V, envelope decay=0.77 s^-1, R=700 Ω)
// were FITTED so the average measured period matches the PDF value 0.824 s.
// Treat the whole L(t) law as "tajribaga moslangan" (experiment-fitted),
// not as a datasheet/first-principles result.
// L_eff(t) = L_nominal * (1 - depth * A(t)/(A(t)+A_sat)),
// where A(t) is the decaying voltage-amplitude envelope.

export interface LcParams {
  capacitanceF: number;
  nominalInductanceH: number;
  saturationDepth: number;
  saturationAmplitudeV: number;
  envelopeDecayRate: number;
  resistanceOhm: number;
  sourceVoltage: number;
  durationS: number;
  stepS: number;
}

export const LC_DEFAULTS: LcParams = {
  capacitanceF: 40e-6,
  nominalInductanceH: 500,
  saturationDepth: 0.28,
  saturationAmplitudeV: 0.3,
  envelopeDecayRate: 0.77,
  resistanceOhm: 700,
  sourceVoltage: 3,
  durationS: 6,
  stepS: 2e-4,
};

export function amplitudeEnvelope(t: number, v0: number, p: LcParams = LC_DEFAULTS): number {
  return v0 * Math.exp(-p.envelopeDecayRate * t);
}

export function coilInductanceAt(t: number, v0: number, p: LcParams = LC_DEFAULTS): number {
  const a = amplitudeEnvelope(t, v0, p);
  const frac = a / (a + p.saturationAmplitudeV);
  return p.nominalInductanceH * (1 - p.saturationDepth * frac);
}

export interface LcTrace {
  t: number[];
  v: number[];
  i: number[];
}

export function simulateLc(p: LcParams = LC_DEFAULTS, v0?: number): LcTrace {
  const start = v0 ?? p.sourceVoltage;
  const n = Math.floor(p.durationS / p.stepS);
  const t: number[] = new Array(n + 1);
  const v: number[] = new Array(n + 1);
  const i: number[] = new Array(n + 1);
  let cv = start;
  let ci = 0;
  const deriv = (tt: number, vv: number, ii: number): [number, number] => {
    const l = coilInductanceAt(tt, start, p);
    return [ii / p.capacitanceF, -(vv + p.resistanceOhm * ii) / l];
  };
  t[0] = 0;
  v[0] = cv;
  i[0] = ci;
  for (let k = 0; k < n; k += 1) {
    const h = p.stepS;
    const t0 = t[k];
    const [a1, b1] = deriv(t0, cv, ci);
    const [a2, b2] = deriv(t0 + h / 2, cv + (a1 * h) / 2, ci + (b1 * h) / 2);
    const [a3, b3] = deriv(t0 + h / 2, cv + (a2 * h) / 2, ci + (b2 * h) / 2);
    const [a4, b4] = deriv(t0 + h, cv + a3 * h, ci + b3 * h);
    cv += (h / 6) * (a1 + 2 * a2 + 2 * a3 + a4);
    ci += (h / 6) * (b1 + 2 * b2 + 2 * b3 + b4);
    t[k + 1] = t0 + h;
    v[k + 1] = cv;
    i[k + 1] = ci;
  }
  return { t, v, i };
}

// Times of positive local maxima of the capacitor voltage (same-polarity
// peaks are one full period apart).
export function findPositivePeaks(trace: LcTrace, threshold = 0.03): number[] {
  const peaks: number[] = [];
  for (let k = 1; k < trace.v.length - 1; k += 1) {
    const vv = trace.v[k];
    if (vv > threshold && vv >= trace.v[k - 1] && vv > trace.v[k + 1]) peaks.push(trace.t[k]);
  }
  return peaks;
}

export function measurePeriods(trace: LcTrace, threshold = 0.03): number[] {
  const peaks = findPositivePeaks(trace, threshold);
  const out: number[] = [];
  for (let k = 1; k < peaks.length; k += 1) out.push(peaks[k] - peaks[k - 1]);
  return out;
}

export function average(values: number[]): number {
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : NaN;
}

export function theoreticalPeriod(p: LcParams = LC_DEFAULTS): number {
  return 2 * Math.PI * Math.sqrt(p.nominalInductanceH * p.capacitanceF);
}

export function experimentalLC(avgPeriodS: number): number {
  return (avgPeriodS / (2 * Math.PI)) ** 2;
}

export function theoreticalLC(p: LcParams = LC_DEFAULTS): number {
  return p.nominalInductanceH * p.capacitanceF;
}
