import { describe, expect, it } from 'vitest';
import { EXPECTED_TRUTH, GATES, INPUT_COMBOS, checkLaw, gateOutput, truthTable, type LawId } from './model';

// Expected values are the standard Boolean truth tables from the PDF.
describe('logic gates truth tables', () => {
  it('covers all 5 gates', () => {
    expect(GATES.map((g) => g.id)).toEqual(['and', 'or', 'xor', 'not', 'nand']);
  });

  it('every gate matches its full truth table', () => {
    for (const gate of GATES) {
      const table = truthTable(gate.id);
      expect(table).toHaveLength(4);
      table.forEach((row, i) => {
        expect(row.out, `${gate.id} combo ${i}`).toBe(EXPECTED_TRUTH[gate.id][i]);
      });
    }
  });

  it('AND = 1 only at 11; OR = 0 only at 00; XOR differs; NAND = NOT AND', () => {
    expect(INPUT_COMBOS.map(([a, b]) => gateOutput('and', a, b))).toEqual([0, 0, 0, 1]);
    expect(INPUT_COMBOS.map(([a, b]) => gateOutput('or', a, b))).toEqual([0, 1, 1, 1]);
    expect(INPUT_COMBOS.map(([a, b]) => gateOutput('xor', a, b))).toEqual([0, 1, 1, 0]);
    expect(INPUT_COMBOS.map(([a, b]) => gateOutput('nand', a, b))).toEqual([1, 1, 1, 0]);
    expect(INPUT_COMBOS.map(([a]) => gateOutput('not', a, 0))).toEqual([1, 1, 0, 0]);
  });
});

describe('Boolean algebra laws from PDF', () => {
  const laws: LawId[] = ['commutative', 'idempotent', 'absorption', 'negation', 'double-negation'];
  it.each(laws)('%s holds for all input combos', (law) => {
    const res = checkLaw(law);
    expect(res.ok).toBe(true);
    expect(res.checked).toBe(4);
  });
});
