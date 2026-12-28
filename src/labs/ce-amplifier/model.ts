import { BD137, ceSmallSignalGain, solveCeOperatingPoint, type CeStageParams } from '../../engines/physics/bjt';

// PDF fig.5 stand (12-L): Vcc=+9 V, R1=47 kΩ fixed, R2=47 kΩ variable
// (operating point), Rc=10 kΩ, Re=1 kΩ, and a series branch Rv=10 kΩ
// variable + Ce=470 µF in parallel with Re (AC only). C1=47 µF, C2=100 µF.
// R2 default lands the stage near the symmetric-output point UCE≈Vcc/2;
// no values are tuned to hit the PDF gains 10.5 / 144.
export const CE_DEFAULTS: CeStageParams = {
  vcc: 9,
  r1: 47e3,
  r2: 5900,
  rc: 10e3,
  re: 1e3,
  reVar: 10e3,
  bjt: BD137,
};

export interface CeEvaluation {
  op: ReturnType<typeof solveCeOperatingPoint>;
  gain: number; // gain at the current Rv setting
  gainMin: number; // gain with Rv at max (10 kΩ)
  gainMax: number; // gain with Rv→0
  rth: number;
  rin: number;
  ro: number;
  gm: number;
  rpi: number;
}

export function evaluateCeStage(s: CeStageParams): CeEvaluation {
  const op = solveCeOperatingPoint(s);
  const g = ceSmallSignalGain(s, op);
  const gMin = ceSmallSignalGain({ ...s, reVar: 10e3 }, op).gain;
  const gMax = ceSmallSignalGain({ ...s, reVar: 1 }, op).gain;
  return {
    op,
    gain: g.gain,
    gainMin: gMin,
    gainMax: gMax,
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
