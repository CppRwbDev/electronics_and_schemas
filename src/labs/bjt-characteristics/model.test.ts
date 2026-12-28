import { describe, expect, it } from 'vitest';
import {
  ccInputPoint,
  ccInputSeries,
  ccOutputPoint,
  ccOutputSeries,
  effectiveBeta,
  inputPoint,
  inputSeries,
  mp42WithBeta,
  outputPoint,
  outputSeries,
  solveUbeForIb,
  MP42_BETA_DEFAULT,
} from './model';
import { MP42 } from '../../engines/physics/bjt';

const p = mp42WithBeta(MP42_BETA_DEFAULT);

describe('bjt-characteristics model (MP42, beta≈30)', () => {
  it('input characteristic: Ib rises steeply with Ube at fixed Uce', () => {
    const a = inputPoint(p, 0.25, 4);
    const b = inputPoint(p, 0.3, 4);
    expect(b.ib).toBeGreaterThan(a.ib * 3);
    // beta is marked as ~30 assumption; Early effect lifts Ic/Ib a bit
    expect(effectiveBeta(a.ib, a.ic)).toBeGreaterThan(20);
    expect(effectiveBeta(a.ib, a.ic)).toBeLessThan(45);
  });

  it('input family: larger |Uce| gives slightly larger Ic (Early effect)', () => {
    const ic4 = inputPoint(p, 0.3, 4).ic;
    const ic10 = inputPoint(p, 0.3, 10).ic;
    expect(ic10).toBeGreaterThan(ic4);
    expect(ic10 / ic4).toBeLessThan(1.5);
  });

  it('output characteristic: fixed Ib preset reproduces target Ib', () => {
    for (const target of [100e-6, 150e-6, 200e-6]) {
      for (const uce of [4, 8, 12]) {
        const pt = outputPoint(p, target, uce);
        expect(Math.abs(pt.ib - target) / target).toBeLessThan(0.05);
        expect(pt.ic).toBeGreaterThan(0);
      }
    }
  });

  it('output family: Ic grows with |Uce| (Early slope)', () => {
    const lo = outputPoint(p, 100e-6, 4).ic;
    const hi = outputPoint(p, 100e-6, 12).ic;
    expect(hi).toBeGreaterThan(lo);
  });

  it('beta slider changes the characteristics', () => {
    const p60 = mp42WithBeta(60);
    const ib30 = inputPoint(p, 0.3, 4).ib;
    const ib60 = inputPoint(p60, 0.3, 4).ib;
    expect(ib60).toBeLessThan(ib30);
  });

  it('chart series group measurements correctly', () => {
    const ins = inputSeries([
      { kind: 'input', uce: 4, ube: 0.25, ib: 15e-6 },
      { kind: 'input', uce: 4, ube: 0.3, ib: 110e-6 },
      { kind: 'input', uce: 6, ube: 0.3, ib: 115e-6 },
    ]);
    expect(ins).toHaveLength(2);
    expect(ins[0].points[0].x).toBeCloseTo(250);
    const outs = outputSeries([
      { kind: 'output', ibTarget: 100e-6, uce: 4, ube: 0.3, ib: 100e-6, ic: 3e-3 },
      { kind: 'output', ibTarget: 150e-6, uce: 4, ube: 0.31, ib: 150e-6, ic: 4.5e-3 },
    ]);
    expect(outs).toHaveLength(2);
    expect(outs[0].points[0].y).toBeCloseTo(3);
  });

  it('MP42 base params are the assumed germanium p-n-p set', () => {
    expect(MP42.betaF).toBe(30);
    expect(solveUbeForIb(p, 100e-6, 6)).toBeGreaterThan(0.2);
    expect(solveUbeForIb(p, 100e-6, 6)).toBeLessThan(0.45);
  });
});

describe('bjt-characteristics common collector (UK, exercise II)', () => {
  it('input: Ib=f(Ubk) rises steeply as Ubk→Uek (Ube grows)', () => {
    const a = ccInputPoint(p, 3.68, 4); // ube = 0.32
    const b = ccInputPoint(p, 3.62, 4); // ube = 0.38
    expect(b.ube).toBeGreaterThan(a.ube);
    expect(b.ib).toBeGreaterThan(a.ib * 3);
    // sanity: ube + ubk = uek in the active region
    expect(a.ube + a.ubk).toBeCloseTo(4, 5);
  });

  it('input: Ubk too close to Uek shuts the transistor off', () => {
    const pt = ccInputPoint(p, 3.995, 4); // ube = 0.005
    expect(pt.ib).toBe(0);
    expect(pt.ic).toBe(0);
  });

  it('input family: larger |Uek| slightly raises Ic (Early effect)', () => {
    const ic4 = ccInputPoint(p, 5.68, 6).ic;
    const ic10 = ccInputPoint(p, 9.68, 10).ic;
    expect(ic10).toBeGreaterThan(ic4);
    expect(ic10 / ic4).toBeLessThan(1.5);
  });

  it('output: Ie ≈ (β+1)·Ib and reproduces the Ib preset', () => {
    for (const target of [150e-6, 200e-6]) {
      for (const uek of [4, 8, 12]) {
        const pt = ccOutputPoint(p, target, uek);
        expect(Math.abs(pt.ib - target) / target).toBeLessThan(0.05);
        expect(pt.ie).toBeGreaterThan(pt.ib * 20);
        expect(pt.ie).toBeLessThan(pt.ib * 60);
      }
    }
  });

  it('output family: Ie grows with |Uek| (Early slope)', () => {
    const lo = ccOutputPoint(p, 150e-6, 4).ie;
    const hi = ccOutputPoint(p, 150e-6, 12).ie;
    expect(hi).toBeGreaterThan(lo);
  });

  it('cc chart series group measurements correctly', () => {
    const ins = ccInputSeries([
      { kind: 'ccInput', uek: 4, ubk: 3.68, ube: 0.32, ib: 200e-6, ic: 6e-3 },
      { kind: 'ccInput', uek: 6, ubk: 5.68, ube: 0.32, ib: 210e-6, ic: 6.3e-3 },
    ]);
    expect(ins).toHaveLength(2);
    expect(ins[0].points[0].x).toBeCloseTo(3680);
    const outs = ccOutputSeries([
      { kind: 'ccOutput', ibTarget: 150e-6, uek: 4, ube: 0.3, ib: 150e-6, ie: 5e-3 },
      { kind: 'ccOutput', ibTarget: 200e-6, uek: 4, ube: 0.31, ib: 200e-6, ie: 7e-3 },
    ]);
    expect(outs).toHaveLength(2);
    expect(outs[0].points[0].y).toBeCloseTo(5);
  });
});
