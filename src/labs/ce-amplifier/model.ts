import { BD137, ceSmallSignalGain, solveCeOperatingPoint, type CeStageParams } from '../../engines/physics/bjt';

// Defaults reproduce the PDF operating point: UBE≈0.57 V, UCE≈4.5 V at
// EK = 9 V, Rc = 10 kΩ, Ic ≈ 0.41 mA. R2 (bias) and Re are the stand's
// variable resistors; bypass capacitor Ce switches Re for AC.
export const CE_DEFAULTS: CeStageParams = {
  vcc: 9,
  r1: 10e3,
  r2: 1150,
  rc: 10e3,
  re: 850,
  bjt: BD137,
};

export interface CeEvaluation {
  op: ReturnType<typeof solveCeOperatingPoint>;
  gain: number; // gain under the current bypass-capacitor state
  gainOther: number; // gain under the opposite state
  rth: number;
  rin: number;
  ro: number;
  gm: number;
  rpi: number;
}

export function evaluateCeStage(s: CeStageParams, bypassed: boolean): CeEvaluation {
  const op = solveCeOperatingPoint(s);
  const g = ceSmallSignalGain(s, op, bypassed);
  const other = ceSmallSignalGain(s, op, !bypassed);
  return {
    op,
    gain: g.gain,
    gainOther: other.gain,
    rth: g.rth,
    rin: g.rin,
    ro: g.ro,
    gm: g.gm,
    rpi: g.rpi,
  };
}

// Output peak-to-peak amplitude limited by the available collector swing:
// vc may move between ve+Vce(sat) and ~vcc. Returns { pp, clipped }.
export function outputAmplitude(gain: number, inputPpV: number, op: CeEvaluation['op'], vcc: number): { pp: number; clipped: boolean } {
  const ideal = gain * inputPpV;
  const up = vcc - op.vc;
  const down = op.vce - 0.3;
  const headroomPp = 2 * Math.min(up, down);
  const pp = Math.min(ideal, Math.max(headroomPp, 0));
  return { pp, clipped: ideal > headroomPp + 1e-9 };
}
