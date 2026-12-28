import { solveDcCircuit, type DcCircuit, type DcSolution } from '../../engines/circuit';

export const WIRE_LENGTH_M = 1;
export const WIRE_RESISTANCE_OHM = 10;
export const GALVANOMETER_RESISTANCE_OHM = 100;
export const RELATIVE_BALANCE_TOLERANCE = 0.01;
export const MAX_SOURCE_VOLTAGE = 2;
export const DECREE_MAX_CURRENT_A = 0.25;
export const GMIN_RESISTANCE_OHM = 1_000_000_000;

export interface RxOption {
  id: string;
  label: string;
  value: number;
  factor: number;
}

export const RX_OPTIONS: RxOption[] = [
  { id: 'rx-a', label: 'A', value: 10, factor: 1.013 },
  { id: 'rx-b', label: 'B', value: 100, factor: 0.992 },
  { id: 'rx-c', label: 'C', value: 1000, factor: 1.019 },
];

export function rxActualForOption(option: RxOption): number {
  return option.value * option.factor;
}

export const TERMINAL_IDS = [
  'SP',
  'SN',
  'WL',
  'WR',
  'WC',
  'Rxa',
  'Rxb',
  'Ra',
  'Rb',
  'Ga',
  'Gb',
  'Ta',
  'Tb',
  'Tc',
] as const;

export type TerminalId = (typeof TERMINAL_IDS)[number];

export interface Point {
  x: number;
  y: number;
}

const WIRE_X0 = 260;
const WIRE_X1 = 740;
const WIRE_Y = 500;

export function terminalPositions(contactCm: number): Record<TerminalId, Point> {
  const x = WIRE_X0 + (contactCm / 100) * (WIRE_X1 - WIRE_X0);
  return {
    SP: { x: 190, y: 370 },
    SN: { x: 190, y: 410 },
    WL: { x: WIRE_X0, y: WIRE_Y },
    WR: { x: WIRE_X1, y: WIRE_Y },
    WC: { x, y: WIRE_Y },
    Rxa: { x: 300, y: 207 },
    Rxb: { x: 450, y: 207 },
    Ra: { x: 620, y: 207 },
    Rb: { x: 800, y: 207 },
    Ga: { x: 560, y: 300 },
    Gb: { x: 640, y: 370 },
    Ta: { x: 480, y: 120 },
    Tb: { x: 540, y: 120 },
    Tc: { x: 600, y: 120 },
  };
}

export const WIRE_GEOMETRY = { x0: WIRE_X0, x1: WIRE_X1, y: WIRE_Y };

class Dsu {
  private parent = new Map<string, string>();

  find(x: string): string {
    if (!this.parent.has(x)) this.parent.set(x, x);
    let root = x;
    while (this.parent.get(root) !== root) {
      root = this.parent.get(root)!;
    }
    let cur = x;
    while (this.parent.get(cur) !== cur) {
      const next = this.parent.get(cur)!;
      this.parent.set(cur, root);
      cur = next;
    }
    return root;
  }

  union(a: string, b: string): void {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra !== rb) this.parent.set(ra, rb);
  }

  ensure(x: string): void {
    if (!this.parent.has(x)) this.parent.set(x, x);
  }
}

export interface WheatstoneInput {
  wires: Array<{ a: string; b: string }>;
  contactCm: number;
  rOhm: number;
  sourceVoltage: number;
  rx: number;
}

export interface WheatstoneAnalysis {
  correct: boolean;
  errors: string[];
  balanced: boolean;
  canMeasure: boolean;
  s1: number;
  s2: number;
  nodeOf: Record<TerminalId, string>;
  galvanometerCurrentLimit: number;
}

export interface WheatstoneResult {
  circuit: DcCircuit;
  solution: DcSolution;
  analysis: WheatstoneAnalysis;
  galvanometerVoltage: number;
  galvanometerCurrent: number;
  branchCurrents: {
    rx: number;
    r: number;
    galvanometer: number;
    wireLeft: number;
    wireRight: number;
  };
  measuredRx?: number;
}

function clampContact(contactCm: number): number {
  return Math.min(99, Math.max(1, contactCm));
}

function clampResistance(value: number): number {
  return Math.max(value, 0.1);
}

interface SolvedWheatstone {
  circuit: DcCircuit;
  solution: DcSolution;
  nodeOf: Record<TerminalId, string>;
  s1: number;
  s2: number;
  rValue: number;
}

function solveWheatstone(input: WheatstoneInput, rxValue: number): SolvedWheatstone {
  const contactCm = clampContact(input.contactCm);
  const s1 = contactCm / 100;
  const s2 = (100 - contactCm) / 100;

  const dsu = new Dsu();
  for (const id of TERMINAL_IDS) dsu.ensure(id);
  dsu.union('Ta', 'Tb');
  dsu.union('Tb', 'Tc');
  if (contactCm <= 0) dsu.union('WL', 'WC');
  if (contactCm >= 100) dsu.union('WC', 'WR');
  const terminalSet = new Set<string>(TERMINAL_IDS);
  for (const w of input.wires) {
    if (terminalSet.has(w.a) && terminalSet.has(w.b)) dsu.union(w.a, w.b);
  }

  const nodeOf = {} as Record<TerminalId, string>;
  for (const id of TERMINAL_IDS) nodeOf[id] = dsu.find(id);

  const n = (id: TerminalId) => nodeOf[id];
  const resistors: DcCircuit['resistors'] = [];
  const sources: DcCircuit['sources'] = [];

  const rValue = clampResistance(input.rOhm);
  const rx = clampResistance(rxValue);

  resistors.push({ a: n('Rxa'), b: n('Rxb'), resistance: rx });
  resistors.push({ a: n('Ra'), b: n('Rb'), resistance: rValue });
  resistors.push({ a: n('Ga'), b: n('Gb'), resistance: GALVANOMETER_RESISTANCE_OHM });

  if (s1 > 0) resistors.push({ a: n('WL'), b: n('WC'), resistance: WIRE_RESISTANCE_OHM * s1 });
  if (s2 > 0) resistors.push({ a: n('WC'), b: n('WR'), resistance: WIRE_RESISTANCE_OHM * s2 });

  sources.push({ positive: n('SP'), negative: n('SN'), voltage: input.sourceVoltage });

  const nodeSet = new Set<string>();
  for (const r of resistors) {
    nodeSet.add(r.a);
    nodeSet.add(r.b);
  }
  for (const s of sources) {
    nodeSet.add(s.positive);
    nodeSet.add(s.negative);
  }
  const ground = n('SN');
  for (const node of nodeSet) {
    if (node !== ground) resistors.push({ a: node, b: ground, resistance: GMIN_RESISTANCE_OHM });
  }

  const circuit: DcCircuit = { nodes: [...nodeSet], resistors, sources };
  const solution = solveDcCircuit(circuit);

  return { circuit, solution, nodeOf, s1, s2, rValue };
}

function galvanometerCurrent(solution: DcSolution, nodeOf: Record<TerminalId, string>): number {
  const ga = solution.voltages[nodeOf.Ga];
  const gb = solution.voltages[nodeOf.Gb];
  if (ga === undefined || gb === undefined) return NaN;
  return (gb - ga) / GALVANOMETER_RESISTANCE_OHM;
}

function currentLimitFor(input: WheatstoneInput, solved: SolvedWheatstone): number {
  const candidateRx = (solved.rValue * solved.s1) / solved.s2;
  if (!Number.isFinite(candidateRx) || candidateRx <= 0) return NaN;
  const rxCenter = clampResistance(candidateRx);
  const currentAt = (rx: number) => {
    const next = solveWheatstone(input, rx);
    return galvanometerCurrent(next.solution, next.nodeOf);
  };
  const center = currentAt(rxCenter);
  const low = currentAt(rxCenter * (1 - RELATIVE_BALANCE_TOLERANCE));
  const high = currentAt(rxCenter * (1 + RELATIVE_BALANCE_TOLERANCE));
  if (![center, low, high].every(Number.isFinite)) return NaN;
  return Math.min(Math.abs(low - center), Math.abs(high - center));
}

export function buildWheatstoneModel(input: WheatstoneInput): WheatstoneResult {
  const solved = solveWheatstone(input, input.rx);
  const { circuit, solution, nodeOf, s1, s2, rValue } = solved;

  const galvVoltage = solution.voltages[nodeOf.Gb] !== undefined && solution.voltages[nodeOf.Ga] !== undefined
    ? solution.voltages[nodeOf.Gb] - solution.voltages[nodeOf.Ga]
    : NaN;
  const galvCurrent = galvanometerCurrent(solution, nodeOf);

  const voltageAt = (id: TerminalId) => solution.voltages[nodeOf[id]] ?? NaN;
  const currentBetween = (a: TerminalId, b: TerminalId, resistance: number) => {
    const va = voltageAt(a);
    const vb = voltageAt(b);
    if (!Number.isFinite(va) || !Number.isFinite(vb)) return NaN;
    return (va - vb) / resistance;
  };
  const branchCurrents = {
    rx: currentBetween('Rxa', 'Rxb', clampResistance(input.rx)),
    r: currentBetween('Ra', 'Rb', rValue),
    galvanometer: galvCurrent,
    wireLeft: s1 > 0 ? currentBetween('WL', 'WC', WIRE_RESISTANCE_OHM * s1) : 0,
    wireRight: s2 > 0 ? currentBetween('WC', 'WR', WIRE_RESISTANCE_OHM * s2) : 0,
  };

  const sameSet = (a: string, b: string, c: string, d: string) => {
    const left = new Set([a, b]);
    const right = new Set([c, d]);
    return left.size === 2 && right.size === 2 && left.has(c) && left.has(d) && right.has(a) && right.has(b);
  };

  const errors: string[] = [];
  const n = (id: TerminalId) => nodeOf[id];
  if (n('SP') === n('SN')) errors.push('wheatstone.err.short');
  if (!(sameSet(n('SP'), n('SN'), n('WL'), n('WR')))) errors.push('wheatstone.err.sourceAcross');
  const tNode = n('Ta');
  if (!sameSet(n('Rxa'), n('Rxb'), n('WL'), tNode)) errors.push('wheatstone.err.rxLink');
  if (!sameSet(n('Ra'), n('Rb'), n('WR'), tNode)) errors.push('wheatstone.err.rLink');
  if (!sameSet(n('Ga'), n('Gb'), tNode, n('WC'))) errors.push('wheatstone.err.galvLink');
  if (input.sourceVoltage > MAX_SOURCE_VOLTAGE + 1e-9) errors.push('wheatstone.err.voltage');
  if (input.rOhm < 1) errors.push('wheatstone.err.rValue');
  if (Number.isFinite(branchCurrents.r) && Math.abs(branchCurrents.r) > DECREE_MAX_CURRENT_A) {
    errors.push('wheatstone.err.decadeCurrent');
  }

  const candidateRx = (rValue * s1) / s2;
  const galvanometerCurrentLimit = errors.length === 0 ? currentLimitFor(input, solved) : NaN;
  const balanced =
    errors.length === 0 &&
    Number.isFinite(galvCurrent) &&
    Number.isFinite(galvanometerCurrentLimit) &&
    Math.abs(galvCurrent) <= galvanometerCurrentLimit;
  const canMeasure = balanced && s2 > 0;
  const measuredRx = canMeasure ? candidateRx : undefined;

  return {
    circuit,
    solution,
    analysis: {
      correct: errors.length === 0,
      errors,
      balanced,
      canMeasure,
      s1,
      s2,
      nodeOf,
      galvanometerCurrentLimit,
    },
    galvanometerVoltage: galvVoltage,
    galvanometerCurrent: galvCurrent,
    branchCurrents,
    measuredRx,
  };
}
