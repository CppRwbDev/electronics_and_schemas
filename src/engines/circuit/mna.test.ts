import { describe, expect, it } from 'vitest';
import { solveDcCircuit } from './mna';

describe('solveDcCircuit', () => {
  it('solves a simple resistive divider', () => {
    const result = solveDcCircuit({
      nodes: ['A', 'B', 'GND'],
      resistors: [
        { a: 'A', b: 'GND', resistance: 1000 },
        { a: 'A', b: 'B', resistance: 1000 },
        { a: 'B', b: 'GND', resistance: 1000 },
      ],
      sources: [{ positive: 'A', negative: 'GND', voltage: 10 }],
    });
    expect(result.error).toBeUndefined();
    expect(result.voltages.A).toBeCloseTo(10, 6);
    expect(result.voltages.B).toBeCloseTo(5, 6);
    expect(result.voltages.GND).toBe(0);
  });

  it('returns an error for a shorted voltage source', () => {
    const result = solveDcCircuit({
      nodes: ['A'],
      resistors: [],
      sources: [{ positive: 'A', negative: 'A', voltage: 1 }],
    });
    expect(result.error).toBeTruthy();
  });

  it('balances a Wheatstone-like bridge at the midpoint', () => {
    // Source across L-R, Rx between L-T, R between T-R, galvanometer T-C.
    // Wire L-C = 5 ohm and C-R = 5 ohm at the midpoint; Rx = R = 100 ohm.
    const result = solveDcCircuit({
      nodes: ['L', 'R', 'T', 'C'],
      resistors: [
        { a: 'L', b: 'C', resistance: 5 },
        { a: 'C', b: 'R', resistance: 5 },
        { a: 'L', b: 'T', resistance: 100 },
        { a: 'T', b: 'R', resistance: 100 },
        { a: 'T', b: 'C', resistance: 1e7 },
      ],
      sources: [{ positive: 'R', negative: 'L', voltage: 2 }],
    });
    expect(result.error).toBeUndefined();
    expect(result.voltages.L).toBe(0);
    expect(result.voltages.R).toBeCloseTo(2, 6);
    expect(result.voltages.T).toBeCloseTo(1, 4);
    expect(result.voltages.C).toBeCloseTo(1, 4);
    expect(Math.abs(result.voltages.T - result.voltages.C)).toBeLessThan(1e-3);
  });
});
