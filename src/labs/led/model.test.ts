import { describe, expect, it } from 'vitest';
import { LED_MODELS, ledCurrentAtVoltage, ledOperatingPoint } from './model';

describe('led model PDF table', () => {
  it('reproduces the 4 LED V-I table points', () => {
    for (const led of LED_MODELS) {
      for (const [u, iMa] of led.points) {
        expect(ledCurrentAtVoltage(led, u) * 1000).toBeCloseTo(iMa, 6);
      }
    }
  });

  it('keeps the 30 mA limit visible at high source voltage', () => {
    const green = LED_MODELS[0];
    const op = ledOperatingPoint(green, 'forward', 12, 100);
    expect(op.overcurrent).toBe(true);
    expect(op.current).toBeGreaterThan(0.03);
  });

  it('reverse bias gives only leakage current', () => {
    const green = LED_MODELS[0];
    const op = ledOperatingPoint(green, 'reverse', 5, 100);
    expect(Math.abs(op.current)).toBeLessThan(1e-6);
  });
});
