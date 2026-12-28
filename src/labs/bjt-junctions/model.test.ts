import { describe, expect, it } from 'vitest';
import { BJT_MODELS, bjtBias, bjtOperatingPoint, junctionOf } from './model';

const npn = BJT_MODELS[0]; // BD137
const pnp = BJT_MODELS[1]; // BD138

describe('bjt junctions as diodes (PDF tables 1-6)', () => {
  it('junction mapping: BE, BK conduct; KE blocks', () => {
    expect(junctionOf('B', 'E')).toBe('BE');
    expect(junctionOf('C', 'B')).toBe('BK');
    expect(junctionOf('K' as never, 'E')).toBe('KE'); // K is C here
    expect(junctionOf('C', 'E')).toBe('KE');
  });

  it('NPN BE/BK forward ~0.7 V at 5 mA (PDF: 0.7 V, 5 mA)', () => {
    for (const j of ['BE', 'BK'] as const) {
      const bias = bjtBias(npn, j, 'IN');
      expect(bias).toBe('forward');
      // find source voltage giving ~5 mA with R=100
      let op = bjtOperatingPoint(j, bias, 0, 100);
      for (let u = 0.5; u <= 1.5; u += 0.01) {
        op = bjtOperatingPoint(j, bias, u, 100);
        if (op.current >= 0.005) break;
      }
      expect(op.current).toBeGreaterThan(0.004);
      expect(op.current).toBeLessThan(0.006);
      expect(op.voltage).toBeGreaterThan(0.6);
      expect(op.voltage).toBeLessThan(0.8);
    }
  });

  it('NPN reverse gives ~zero current at 2 V (PDF: 2 V -> 0 mA)', () => {
    const op = bjtOperatingPoint('BE', 'reverse', 2, 100);
    expect(Math.abs(op.current)).toBeLessThan(1e-9);
  });

  it('PNP is mirrored: conducts when base is on OUT rail', () => {
    expect(bjtBias(pnp, 'BE', 'OUT')).toBe('forward');
    expect(bjtBias(pnp, 'BE', 'IN')).toBe('reverse');
    const op = bjtOperatingPoint('BK', 'forward', 1.2, 100);
    expect(op.current).toBeGreaterThan(0);
  });

  it('KE blocks in both directions for both transistor types', () => {
    for (const m of BJT_MODELS) {
      for (const rail of ['IN', 'OUT'] as const) {
        const bias = bjtBias(m, 'KE', rail);
        expect(bias).toBe('block');
        const op = bjtOperatingPoint('KE', bias, 2, 100);
        expect(Math.abs(op.current)).toBeLessThan(1e-9);
      }
    }
  });
});
