import { describe, expect, it } from 'vitest';
import { VACUUM_HEATERS, vacuumDiodeCurrent, vacuumRegion } from './model';

// PDF "O'lchash misollari" table (P 3.8.1.1), UA in V, IA in mA.
const PDF_TABLE: Record<string, Record<number, number>> = {
  '5.0': { 6: 0.03, 10: 0.045, 16: 0.0515, 20: 0.052, 26: 0.053, 30: 0.053, 36: 0.054, 40: 0.055, 46: 0.055, 50: 0.0555, 56: 0.056, 60: 0.056, 70: 0.056, 80: 0.057, 90: 0.058, 100: 0.058, 110: 0.058 },
  '5.5': { 6: 0.06, 10: 0.115, 16: 0.21, 20: 0.22, 26: 0.28, 30: 0.28, 36: 0.28, 40: 0.29, 46: 0.29, 50: 0.29, 56: 0.29, 60: 0.29, 70: 0.29, 80: 0.29, 90: 0.29, 100: 0.29, 110: 0.29 },
  '6.0': { 6: 0.06, 10: 0.15, 16: 0.29, 20: 0.4, 26: 0.555, 30: 0.65, 36: 0.76, 40: 0.83, 46: 0.94, 50: 0.97, 56: 1.12, 60: 1.15, 70: 1.15, 80: 1.15, 90: 1.15, 100: 1.15, 110: 1.2 },
};

describe('vacuum diode model vs PDF table', () => {
  it('matches PDF rows within 15%', () => {
    for (const h of VACUUM_HEATERS) {
      const rows = PDF_TABLE[h.toFixed(1)];
      for (const [ua, pdfMa] of Object.entries(rows)) {
        const modelMa = vacuumDiodeCurrent(Number(ua), h) * 1000;
        const diff = Math.abs(modelMa - pdfMa) / pdfMa;
        expect(diff, `U=${ua} V, heater=${h}`).toBeLessThan(0.15);
      }
    }
  });

  it('has Langmuir-Child region: I ~ U^1.5 at low voltage', () => {
    const i1 = vacuumDiodeCurrent(10, 6.0);
    const i2 = vacuumDiodeCurrent(20, 6.0);
    // before saturation knee, doubling U should grow I by ~2^1.5 = 2.83
    const ratio = i2 / i1;
    expect(ratio).toBeGreaterThan(2.2);
    expect(ratio).toBeLessThan(3.4);
  });

  it('saturates at higher heater voltage', () => {
    const sat5 = vacuumDiodeCurrent(110, 5.0);
    const sat55 = vacuumDiodeCurrent(110, 5.5);
    const sat6 = vacuumDiodeCurrent(110, 6.0);
    expect(sat6).toBeGreaterThan(sat55);
    expect(sat55).toBeGreaterThan(sat5);
    // saturation currents close to PDF plateau values (mA)
    expect(sat5 * 1000).toBeCloseTo(0.058, 2);
    expect(sat55 * 1000).toBeCloseTo(0.29, 1);
    expect(sat6 * 1000).toBeCloseTo(1.15, 1);
  });

  it('reverse voltage gives ~zero anode current', () => {
    expect(vacuumDiodeCurrent(-10, 6.0)).toBe(0);
    expect(vacuumRegion(-5, 6.0)).toBe('reverse');
  });
});
