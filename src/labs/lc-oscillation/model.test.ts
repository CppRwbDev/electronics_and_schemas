import { describe, expect, it } from 'vitest';
import {
  LC_DEFAULTS,
  average,
  coilInductanceAt,
  experimentalLC,
  measurePeriods,
  simulateLc,
  theoreticalLC,
  theoreticalPeriod,
} from './model';

const trace = simulateLc(LC_DEFAULTS);

describe('lc-oscillation model', () => {
  it('theoretical period matches PDF nominal LC = 0.02 s^2', () => {
    // C = 40 µF, nominal L = 500 H -> T = 2π√(LC) ≈ 0.889 s
    expect(theoreticalLC()).toBeCloseTo(0.02, 5);
    expect(theoreticalPeriod()).toBeCloseTo(0.889, 2);
  });

  it('measured average period is close to the PDF value 0.824 s', () => {
    const periods = measurePeriods(trace);
    const avg = average(periods);
    // PDF average Δt = 0.824 s; model reproduces the current-dependent
    // inductance effect, so allow a small tolerance.
    expect(periods.length).toBeGreaterThanOrEqual(4);
    expect(avg).toBeGreaterThan(0.79);
    expect(avg).toBeLessThan(0.85);
    expect(Math.abs(avg - 0.824)).toBeLessThan(0.03);
  });

  it('experimental LC is below the nominal value, like the PDF 0.0172 vs 0.02', () => {
    const lcExp = experimentalLC(average(measurePeriods(trace)));
    expect(lcExp).toBeLessThan(theoreticalLC());
    expect(lcExp).toBeGreaterThan(0.015);
    expect(lcExp).toBeLessThan(0.019);
  });

  it('oscillation is damped: successive positive peaks decrease', () => {
    const idx: number[] = [];
    for (let k = 1; k < trace.v.length - 1; k += 1) {
      if (trace.v[k] > 0 && trace.v[k] >= trace.v[k - 1] && trace.v[k] > trace.v[k + 1] && trace.v[k] > 0.1) {
        idx.push(k);
      }
    }
    expect(idx.length).toBeGreaterThanOrEqual(3);
    const amps = idx.map((k) => trace.v[k]);
    for (let k = 1; k < amps.length; k += 1) {
      expect(amps[k]).toBeLessThan(amps[k - 1]);
    }
  });

  it('coil inductance is reduced at high amplitude and recovers as it decays', () => {
    const lStart = coilInductanceAt(0, 3);
    const lLate = coilInductanceAt(6, 3);
    expect(lStart).toBeLessThan(lLate);
    expect(lLate).toBeGreaterThan(480);
    expect(lStart).toBeLessThan(LC_DEFAULTS.nominalInductanceH);
  });
});
