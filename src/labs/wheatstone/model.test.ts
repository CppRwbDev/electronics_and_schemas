import { describe, expect, it } from 'vitest';
import { buildWheatstoneModel } from './model';

function correctWires(): Array<{ a: string; b: string }> {
  return [
    { a: 'SP', b: 'WR' },
    { a: 'SN', b: 'WL' },
    { a: 'Rxa', b: 'WL' },
    { a: 'Rxb', b: 'Ta' },
    { a: 'Ra', b: 'Tb' },
    { a: 'Rb', b: 'WR' },
    { a: 'Ga', b: 'Tc' },
    { a: 'Gb', b: 'WC' },
  ];
}

describe('buildWheatstoneModel', () => {
  it('balances at the midpoint and measures Rx = R', () => {
    const result = buildWheatstoneModel({
      wires: correctWires(),
      contactCm: 50,
      rOhm: 100,
      sourceVoltage: 2,
      rx: 100,
    });
    expect(result.analysis.correct).toBe(true);
    expect(result.analysis.balanced).toBe(true);
    expect(result.analysis.canMeasure).toBe(true);
    expect(result.measuredRx).toBeCloseTo(100, 6);
    expect(Math.abs(result.galvanometerVoltage)).toBeLessThan(0.001);
  });

  it('follows Rx = R*s1/s2 away from the midpoint', () => {
    const result = buildWheatstoneModel({
      wires: correctWires(),
      contactCm: 25,
      rOhm: 300,
      sourceVoltage: 2,
      rx: 100,
    });
    expect(result.analysis.correct).toBe(true);
    expect(result.analysis.balanced).toBe(true);
    expect(result.measuredRx).toBeCloseTo(100, 6);
  });

  it('accepts the opposite source polarity', () => {
    const swapped = [
      { a: 'SP', b: 'WL' },
      { a: 'SN', b: 'WR' },
      { a: 'Rxa', b: 'WL' },
      { a: 'Rxb', b: 'Ta' },
      { a: 'Ra', b: 'Tb' },
      { a: 'Rb', b: 'WR' },
      { a: 'Ga', b: 'Tc' },
      { a: 'Gb', b: 'WC' },
    ];
    const result = buildWheatstoneModel({
      wires: swapped,
      contactCm: 50,
      rOhm: 100,
      sourceVoltage: 2,
      rx: 100,
    });
    expect(result.analysis.correct).toBe(true);
    expect(result.analysis.balanced).toBe(true);
    expect(result.measuredRx).toBeCloseTo(100, 6);
  });

  it('rejects a missing galvanometer link', () => {
    const wires = correctWires().filter((w) => !(w.a === 'Ga' && w.b === 'Tc'));
    const result = buildWheatstoneModel({
      wires,
      contactCm: 50,
      rOhm: 100,
      sourceVoltage: 2,
      rx: 100,
    });
    expect(result.analysis.correct).toBe(false);
    expect(result.analysis.errors).toContain('wheatstone.err.galvLink');
    expect(result.analysis.canMeasure).toBe(false);
  });
});
