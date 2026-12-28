import { describe, expect, it } from 'vitest';
import { solveSeriesDiode } from '../../engines/physics/diode';
import { PN_DIODE_MODELS, dynamicResistance, pnOperatingPoint, rectificationCoefficient, vaxForwardPoints, vaxReversePoints } from './model';

const si = PN_DIODE_MODELS[0];
const ge = PN_DIODE_MODELS[1];

describe('pn-diode Shockley model', () => {
  it('reverse current saturates near -Is (µA/nA range)', () => {
    for (const m of PN_DIODE_MODELS) {
      const op = pnOperatingPoint(m, 'reverse', 5, 1000);
      expect(op.current).toBeLessThan(0);
      expect(Math.abs(op.current)).toBeLessThanOrEqual(m.diode.isA * 1.001);
    }
    expect(Math.abs(pnOperatingPoint(si, 'reverse', 5, 1000).current)).toBeLessThan(1e-6);
    expect(Math.abs(pnOperatingPoint(ge, 'reverse', 5, 1000).current)).toBeGreaterThan(1e-7);
  });

  it('forward voltage at ~10 mA is lower for Ge than Si', () => {
    // sweep source until current ~10 mA with small reostat
    const at10mA = (m: typeof si) => {
      for (let u = 0.1; u < 2; u += 0.005) {
        const op = pnOperatingPoint(m, 'forward', u, 10);
        if (Math.abs(op.current - 0.01) < 0.002) return op.diodeVoltage;
      }
      return NaN;
    };
    expect(at10mA(ge)).toBeLessThan(at10mA(si));
    expect(at10mA(si)).toBeGreaterThan(0.5);
    expect(at10mA(si)).toBeLessThan(0.9);
  });

  it('VAX is monotonic in both directions', () => {
    const fwd = vaxForwardPoints(si);
    for (let i = 1; i < fwd.length; i += 1) expect(fwd[i].y).toBeGreaterThanOrEqual(fwd[i - 1].y);
    const rev = vaxReversePoints(si);
    for (let i = 1; i < rev.length; i += 1) expect(rev[i].y).toBeLessThanOrEqual(rev[i - 1].y + 1e-9);
  });

  it('rectification coefficient is large and grows with U', () => {
    const k05 = rectificationCoefficient(si, 0.5);
    const k07 = rectificationCoefficient(si, 0.7);
    expect(k05).toBeGreaterThan(10);
    expect(k07).toBeGreaterThan(k05);
    expect(Number.isFinite(rectificationCoefficient(ge, 0.5))).toBe(true);
  });

  it('dynamic resistance R=U/I matches |U/I|', () => {
    expect(dynamicResistance(0.7, 0.01)).toBeCloseTo(70, 5);
    expect(Number.isNaN(dynamicResistance(0.7, 0))).toBe(true);
  });

  it('approved datasheet-based params (taxmin)', () => {
    expect(si.diode).toEqual({ isA: 5e-9, n: 1.9, seriesResistanceOhm: 0.1 });
    expect(ge.diode).toEqual({ isA: 1e-6, n: 1.4, seriesResistanceOhm: 10 });
  });

  it('1N34A: at terminal 1 V the current stays below 100 mA', () => {
    const sol = solveSeriesDiode(1, 0, ge.diode);
    expect(Math.abs(sol.terminalVoltage)).toBeCloseTo(1, 6);
    expect(sol.current).toBeGreaterThan(0);
    expect(sol.current).toBeLessThan(0.1);
  });

  it('1N4007: ~10 mA forward gives terminal voltage 0.65-0.75 V', () => {
    let op = pnOperatingPoint(si, 'forward', 0, 10);
    for (let u = 0.5; u < 2; u += 0.005) {
      op = pnOperatingPoint(si, 'forward', u, 10);
      if (Math.abs(op.current - 0.01) < 0.0005) break;
    }
    expect(op.current).toBeGreaterThan(0.009);
    expect(op.current).toBeLessThan(0.011);
    expect(Math.abs(op.diodeVoltage)).toBeGreaterThan(0.65);
    expect(Math.abs(op.diodeVoltage)).toBeLessThan(0.75);
  });
});
