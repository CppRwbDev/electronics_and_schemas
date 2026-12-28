import { describe, expect, it } from 'vitest';
import { RX_OPTIONS, buildWheatstoneModel, rxActualForOption } from './model';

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

describe('relative-error balance', () => {
  const CONTACT_R: Record<string, number> = { 'rx-a': 100, 'rx-b': 100, 'rx-c': 1000 };
  const VOLTAGES = [0.5, 1, 1.5, 2];

  const run = (rx: number, contactCm: number, rOhm: number, sourceVoltage: number) =>
    buildWheatstoneModel({ wires: correctWires(), contactCm, rOhm, sourceVoltage, rx });
  const err = (res: ReturnType<typeof run>, actual: number) =>
    res.measuredRx === undefined ? Infinity : Math.abs(res.measuredRx - actual) / actual;

  it('keeps every accepted balance within 1% for A/B/C at U = 0.5/1/1.5/2 V', () => {
    for (const option of RX_OPTIONS) {
      const actual = rxActualForOption(option);
      for (const voltage of VOLTAGES) {
        // Property check on a coarse grid: nothing accepted as balanced may exceed 1%.
        for (let contact = 5; contact <= 95; contact += 5) {
          const res = run(actual, contact, CONTACT_R[option.id], voltage);
          if (res.analysis.balanced) expect(err(res, actual)).toBeLessThanOrEqual(0.01 + 1e-9);
        }
        const baseR = Math.round(actual * 10) / 10;
        for (let k = -10; k <= 10; k++) {
          const res = run(actual, 50, Number((baseR + k * 0.5).toFixed(1)), voltage);
          if (res.analysis.balanced) expect(err(res, actual)).toBeLessThanOrEqual(0.01 + 1e-9);
        }
      }
    }
  });

  it('is achievable within 1% by 0.1 cm contact steps and by 0.1 Ω R steps', () => {
    for (const option of RX_OPTIONS) {
      const actual = rxActualForOption(option);
      for (const voltage of VOLTAGES) {
        const rFixed = CONTACT_R[option.id];
        const ratio = actual / rFixed;
        const idealContact = (ratio / (1 + ratio)) * 100;
        const contacts = [Math.floor(idealContact * 10) / 10, Math.ceil(idealContact * 10) / 10];
        expect(
          contacts.some((c) => {
            const res = run(actual, c, rFixed, voltage);
            return res.analysis.balanced && err(res, actual) <= 0.01;
          }),
        ).toBe(true);

        const baseR = Math.round(actual * 10) / 10;
        const candidates = [baseR - 0.1, baseR, baseR + 0.1].map((r) => Number(r.toFixed(1)));
        expect(
          candidates.some((r) => {
            const res = run(actual, 50, r, voltage);
            return res.analysis.balanced && err(res, actual) <= 0.01;
          }),
        ).toBe(true);
      }
    }
  });
});
