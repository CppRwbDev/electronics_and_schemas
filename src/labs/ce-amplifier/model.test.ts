import { describe, expect, it } from 'vitest';
import { CE_DEFAULTS, evaluateCeStage, outputAmplitude } from './model';
import { bjtCurrents, BD137, MP42 } from '../../engines/physics/bjt';

describe('ce-amplifier model', () => {
  const ev = evaluateCeStage(CE_DEFAULTS, true);

  it('operating point matches the PDF: UBE≈0.57 V, UCE≈4.5 V', () => {
    expect(ev.op.vbe).toBeGreaterThan(0.52);
    expect(ev.op.vbe).toBeLessThan(0.62);
    expect(ev.op.vce).toBeGreaterThan(4.2);
    expect(ev.op.vce).toBeLessThan(4.8);
    expect(ev.op.ic).toBeGreaterThan(0.3e-3);
    expect(ev.op.ic).toBeLessThan(0.55e-3);
  });

  it('gain with bypass capacitor is close to the PDF ~144', () => {
    // PDF: Ku ≈ 144 with Ce connected. Model is computed, not hardcoded.
    expect(ev.gain).toBeGreaterThan(120);
    expect(ev.gain).toBeLessThan(170);
  });

  it('gain without bypass capacitor is close to the PDF ~10.5', () => {
    const evOff = evaluateCeStage(CE_DEFAULTS, false);
    expect(evOff.gain).toBeGreaterThan(8);
    expect(evOff.gain).toBeLessThan(14);
    expect(evOff.gain).toBeLessThan(ev.gain / 5);
  });

  it('larger Re lowers the unbypassed gain', () => {
    const a = evaluateCeStage({ ...CE_DEFAULTS, re: 400 }, false).gain;
    const b = evaluateCeStage({ ...CE_DEFAULTS, re: 1600 }, false).gain;
    expect(a).toBeGreaterThan(b);
  });

  it('output clips when the swing exceeds the collector headroom', () => {
    const small = outputAmplitude(ev.gain, 0.001, ev.op, 9);
    const big = outputAmplitude(ev.gain, 0.3, ev.op, 9);
    expect(small.clipped).toBe(false);
    expect(big.clipped).toBe(true);
    expect(big.pp).toBeGreaterThan(small.pp);
    expect(big.pp).toBeLessThan(ev.gain * 0.3);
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
