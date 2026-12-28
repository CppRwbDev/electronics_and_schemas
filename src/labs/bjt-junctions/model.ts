import { solveSeriesDiode, type ShockleyDiode } from '../../engines/physics/diode';

export interface BjtModel {
  id: string;
  labelKey: string;
  type: 'npn' | 'pnp';
}

export const BJT_MODELS: BjtModel[] = [
  { id: 'bd137', labelKey: 'bjt.bd137', type: 'npn' },
  { id: 'bd138', labelKey: 'bjt.bd138', type: 'pnp' },
];

export type Pin = 'B' | 'E' | 'C';
export type Junction = 'BE' | 'BK' | 'KE';
export type Rail = 'IN' | 'OUT';
export type BjtBias = 'forward' | 'reverse' | 'block' | 'open' | 'short';

const JUNCTION_DIODE: ShockleyDiode = { isA: 1e-14, n: 1, seriesResistanceOhm: 0.2 };
const BLOCK_CURRENT_A = 1e-12;

export function junctionOf(p1: Pin, p2: Pin): Junction {
  const s = new Set([p1, p2]);
  if (s.has('B') && s.has('E')) return 'BE';
  if (s.has('B') && s.has('C')) return 'BK';
  return 'KE';
}

export function pinJunctionLabel(j: Junction): string {
  return j;
}

// Rail convention: IN = '+' rail, OUT = '−' rail.
// NPN: BE/BK conduct when base is on '+' (forward), block when reversed.
// PNP: mirrored — conduct when base is on '−'.
// KE never conducts in either direction (two junctions back-to-back).
export function bjtBias(
  model: BjtModel,
  junction: Junction,
  baseRail: Rail | null,
): BjtBias {
  if (junction === 'KE') return 'block';
  if (!baseRail) return 'open';
  const forwardRail: Rail = model.type === 'npn' ? 'IN' : 'OUT';
  return baseRail === forwardRail ? 'forward' : 'reverse';
}

export interface BjtOperatingPoint {
  bias: BjtBias;
  junction: Junction | null;
  current: number;
  voltage: number;
  overcurrent: boolean;
}

export function bjtOperatingPoint(
  junction: Junction | null,
  bias: BjtBias,
  sourceVoltage: number,
  reostatOhm: number,
): BjtOperatingPoint {
  const vs = Math.max(sourceVoltage, 0);
  const rs = Math.max(reostatOhm, 1);
  if (!junction || bias === 'open' || bias === 'short') {
    return { bias, junction, current: 0, voltage: 0, overcurrent: false };
  }
  if (bias === 'block') {
    return { bias, junction, current: BLOCK_CURRENT_A * (vs > 0 ? 1 : -1), voltage: vs, overcurrent: false };
  }
  const signed = bias === 'forward' ? vs : -vs;
  const sol = solveSeriesDiode(signed, rs, JUNCTION_DIODE);
  return { bias, junction, current: sol.current, voltage: sol.terminalVoltage, overcurrent: Math.abs(sol.current) > 0.02 };
}
