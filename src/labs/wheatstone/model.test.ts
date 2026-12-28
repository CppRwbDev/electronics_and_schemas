import { describe, expect, it } from 'vitest';
import { RX_OPTIONS, buildWheatstoneModel, rxActualForOption, type WheatstoneInput } from './model';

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

describe('galvanometer-current balance', () => {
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

describe('PDF wheatstone-check rows', () => {
  const wires: WheatstoneInput['wires'] = [
    { a: 'SP', b: 'WR' },
    { a: 'SN', b: 'WL' },
    { a: 'Rxa', b: 'WL' },
    { a: 'Rxb', b: 'Ta' },
    { a: 'Ra', b: 'Tb' },
    { a: 'Rb', b: 'WR' },
    { a: 'Ga', b: 'Tc' },
    { a: 'Gb', b: 'WC' },
  ];

  const runPdf = (rx: number, contactCm: number, rOhm: number) =>
    buildWheatstoneModel({ wires, contactCm, rOhm, sourceVoltage: 1, rx });
  const relErr = (res: ReturnType<typeof runPdf>, actual: number) =>
    res.measuredRx === undefined ? Infinity : Math.abs(res.measuredRx - actual) / actual;

  function bestContact(rx: number, rOhm: number) {
    let best = { cm: 50, ig: Infinity, res: runPdf(rx, 50, rOhm) };
    for (let cm = 1; cm < 100; cm += 1) {
      const res = runPdf(rx, cm, rOhm);
      const ig = Math.abs(res.galvanometerCurrent);
      if (ig < best.ig) best = { cm, ig, res };
    }
    const startTenth = Math.max(10, Math.round((best.cm - 1) * 10));
    const endTenth = Math.min(990, Math.round((best.cm + 1) * 10));
    for (let tenth = startTenth; tenth <= endTenth; tenth += 1) {
      const cm = tenth / 10;
      const res = runPdf(rx, cm, rOhm);
      const ig = Math.abs(res.galvanometerCurrent);
      if (ig < best.ig) best = { cm, ig, res };
    }
    return best;
  }

  function bestR(rx: number) {
    const step = rx * 0.001;
    let best = { r: rx, ig: Infinity, res: runPdf(rx, 50, rx) };
    for (let r = rx * 0.9; r <= rx * 1.1 + 1e-9; r += step) {
      const rr = Number(r.toFixed(6));
      const res = runPdf(rx, 50, rr);
      const ig = Math.abs(res.galvanometerCurrent);
      if (ig < best.ig) best = { r: rr, ig, res };
    }
    return best;
  }

  const method1Rows: Array<{ table: string; rx: number; r: number; pdfS1: number; pdfRx: number }> = [
    { table: '1-jadval', rx: 10, r: 3.0, pdfS1: 77.1, pdfRx: 10.1 },
    { table: '1-jadval', rx: 10, r: 5.0, pdfS1: 67.0, pdfRx: 10.2 },
    { table: '1-jadval', rx: 10, r: 10.0, pdfS1: 50.0, pdfRx: 10.0 },
    { table: '1-jadval', rx: 10, r: 15.0, pdfS1: 40.0, pdfRx: 10.0 },
    { table: '1-jadval', rx: 10, r: 20.0, pdfS1: 34.0, pdfRx: 10.3 },
    { table: '1-jadval', rx: 10, r: 30.0, pdfS1: 26.0, pdfRx: 10.5 },
    { table: '2-jadval', rx: 100, r: 30.0, pdfS1: 77.3, pdfRx: 103 },
    { table: '2-jadval', rx: 100, r: 50.0, pdfS1: 67.0, pdfRx: 102 },
    { table: '2-jadval', rx: 100, r: 100, pdfS1: 51.0, pdfRx: 104 },
    { table: '2-jadval', rx: 100, r: 150, pdfS1: 41.0, pdfRx: 104 },
    { table: '2-jadval', rx: 100, r: 300, pdfS1: 26.0, pdfRx: 105 },
    { table: '3-jadval', rx: 1000, r: 300, pdfS1: 77.0, pdfRx: 1004 },
    { table: '3-jadval', rx: 1000, r: 500, pdfS1: 66.7, pdfRx: 1002 },
    { table: '3-jadval', rx: 1000, r: 1000, pdfS1: 50.0, pdfRx: 1000 },
    { table: '3-jadval', rx: 1000, r: 2000, pdfS1: 33.2, pdfRx: 994 },
    { table: '3-jadval', rx: 1000, r: 3000, pdfS1: 24.8, pdfRx: 989 },
  ];

  it('recomputes tables 1-3 through buildWheatstoneModel and solveDcCircuit', () => {
    for (const row of method1Rows) {
      const best = bestContact(row.rx, row.r);
      expect(best.res.analysis.balanced).toBe(true);
      expect(Math.abs(best.res.galvanometerCurrent)).toBeLessThanOrEqual(
        best.res.analysis.galvanometerCurrentLimit + 1e-12,
      );
      expect(relErr(best.res, row.rx)).toBeLessThanOrEqual(0.01 + 1e-9);
      expect(best.cm).toBeGreaterThanOrEqual(1);
      expect(best.cm).toBeLessThanOrEqual(99);
    }
  });

  it('recomputes table 4 at s1 = s2 = 50 cm through the solver', () => {
    for (const rx of [10, 100, 1000]) {
      const best = bestR(rx);
      expect(best.res.analysis.balanced).toBe(true);
      expect(Math.abs(best.res.galvanometerCurrent)).toBeLessThanOrEqual(
        best.res.analysis.galvanometerCurrentLimit + 1e-12,
      );
      expect(relErr(best.res, rx)).toBeLessThanOrEqual(0.01 + 1e-9);
    }
  });
});
