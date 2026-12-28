export type GateId = 'and' | 'or' | 'xor' | 'not' | 'nand';
export type LogicValue = 0 | 1;

export interface GateInfo {
  id: GateId;
  labelKey: string;
  symbol: string;
}

export const GATES: GateInfo[] = [
  { id: 'and', labelKey: 'logic.gate.and', symbol: '&' },
  { id: 'or', labelKey: 'logic.gate.or', symbol: '≥1' },
  { id: 'xor', labelKey: 'logic.gate.xor', symbol: '=1' },
  { id: 'not', labelKey: 'logic.gate.not', symbol: '1' },
  { id: 'nand', labelKey: 'logic.gate.nand', symbol: '&1' },
];

export const INPUT_COMBOS: Array<[LogicValue, LogicValue]> = [
  [0, 0],
  [0, 1],
  [1, 0],
  [1, 1],
];

export function gateOutput(gate: GateId, a: LogicValue, b: LogicValue): LogicValue {
  switch (gate) {
    case 'and': return a === 1 && b === 1 ? 1 : 0;
    case 'or': return a === 1 || b === 1 ? 1 : 0;
    case 'xor': return a !== b ? 1 : 0;
    case 'not': return a === 1 ? 0 : 1;
    case 'nand': return a === 1 && b === 1 ? 0 : 1;
  }
}

// Expected truth tables (Boolean algebra — identical to PDF rostlik jadvallari).
export const EXPECTED_TRUTH: Record<GateId, LogicValue[]> = {
  and: [0, 0, 0, 1],
  or: [0, 1, 1, 1],
  xor: [0, 1, 1, 0],
  not: [1, 1, 0, 0], // depends on A only; b ignored
  nand: [1, 1, 1, 0],
};

export function truthTable(gate: GateId): Array<{ a: LogicValue; b: LogicValue; out: LogicValue }> {
  return INPUT_COMBOS.map(([a, b]) => ({ a, b, out: gateOutput(gate, a, b) }));
}

export type LawId = 'commutative' | 'idempotent' | 'absorption' | 'negation' | 'double-negation';

export const LAWS: LawId[] = ['commutative', 'idempotent', 'absorption', 'negation', 'double-negation'];

// Each law is checked over all (a,b) input combos, mirroring the PDF proofs.
export function checkLaw(law: LawId): { ok: boolean; checked: number } {
  let checked = 0;
  for (const [a, b] of INPUT_COMBOS) {
    checked += 1;
    switch (law) {
      case 'commutative':
        if (gateOutput('and', a, b) !== gateOutput('and', b, a)) return { ok: false, checked };
        if (gateOutput('or', a, b) !== gateOutput('or', b, a)) return { ok: false, checked };
        break;
      case 'idempotent':
        if (gateOutput('and', a, a) !== a || gateOutput('or', a, a) !== a) return { ok: false, checked };
        break;
      case 'absorption':
        if (gateOutput('and', a, gateOutput('or', a, b) as LogicValue) !== a) return { ok: false, checked };
        if (gateOutput('or', a, gateOutput('and', a, b) as LogicValue) !== a) return { ok: false, checked };
        break;
      case 'negation':
        if (gateOutput('and', a, gateOutput('not', a, 0)) !== 0) return { ok: false, checked };
        if (gateOutput('or', a, gateOutput('not', a, 0)) !== 1) return { ok: false, checked };
        break;
      case 'double-negation':
        if (gateOutput('not', gateOutput('not', a, 0), 0) !== a) return { ok: false, checked };
        break;
    }
  }
  return { ok: true, checked };
}
