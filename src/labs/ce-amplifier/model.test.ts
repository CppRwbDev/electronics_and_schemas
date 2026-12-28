import { describe, expect, it } from 'vitest';
import { CE_DEFAULTS, evaluateCeStage, outputAmplitude } from './model';
import { bjtCurrents, BD137, MP42 } from '../../engines/physics/bjt';

describe('ce-amplifier model', () => {
  const ev = evaluateCeStage(CE_DEFAULTS);

  it('operating point matches the PDF: UBE≈0.57 V, UCE≈4.5 V', () => {
    expect(ev.op.vbe).toBeGreaterThan(0.52);
    expect(ev.op.vbe).toBeLessThan(0.62);
    expect(ev.op.vce).toBeGreaterThan(4.2);
    expect(ev.op.vce).toBeLessThan(4.8);
    expect(ev.op.ic).toBeGreaterThan(0.3e-3);
    expect(ev.op.ic).toBeLessThan(0.55e-3);
  });

  it('gain with Rv=10k matches the PDF ~10.5 within ±5%', () => {
    // PDF fig.5: Ku ≈ 10.5. Model gives ~10.1 — inside ±5%.
    expect(ev.gainMin).toBeGreaterThan(10.5 * 0.95);
    expect(ev.gainMin).toBeLessThan(10.5 * 1.05);
  });

  it('gain with Rv→0 matches the PDF ~144 within ±5%', () => {
    expect(ev.gainMax).toBeGreaterThan(144 * 0.95);
    expect(ev.gainMax).toBeLessThan(144 * 1.05);
    expect(ev.gainMax).toBeGreaterThan(ev.gain * 5);
  });

  it('smaller Rv raises the gain monotonically', () => {
    const a = evaluateCeStage({ ...CE_DEFAULTS, reVar: 10e3 }).gain;
    const b = evaluateCeStage({ ...CE_DEFAULTS, reVar: 1e3 }).gain;
    const c = evaluateCeStage({ ...CE_DEFAULTS, reVar: 10 }).gain;
    expect(a).toBeLessThan(b);
    expect(b).toBeLessThan(c);
  });

  it('larger R2 raises the base voltage and collector current', () => {
    const a = evaluateCeStage({ ...CE_DEFAULTS, r2: 4e3 }).op.ic;
    const b = evaluateCeStage({ ...CE_DEFAULTS, r2: 8e3 }).op.ic;
    expect(b).toBeGreaterThan(a);
  });

  it('output clips when the swing exceeds the collector headroom', () => {
    const small = outputAmplitude(ev.gain, 0.001, ev.op, 9);
    const big = outputAmplitude(ev.gainMax, 0.3, ev.op, 9);
    expect(small.clipped).toBe(false);
    expect(big.clipped).toBe(true);
    expect(big.pp).toBeGreaterThan(small.pp);
    expect(big.pp).toBeLessThan(ev.gainMax * 0.3);
  });
});

describe('bjt engine', () => {
  it('BD137 active region: Ic ≈ beta·Ib', () => {
    const c = bjtCurrents(0.65, -5, BD137);
    expect(c.ic).toBeGreaterThan(0);
    expect(c.ic / c.ib).toBeGreaterThan(50);
    expect(c.ic / c.ib).toBeLessThan(150);
  });

  it('MP42 (Ge p-n-p model, magnitudes): beta≈30', () => {
    const c = bjtCurrents(0.3, -4, MP42);
    expect(c.ic).toBeGreaterThan(0);
    const ratio = c.ic / c.ib;
    expect(ratio).toBeGreaterThan(20);
    expect(ratio).toBeLessThan(45);
  });
});
