// Vacuum diode VAX model.
// Space-charge region: Langmuir-Child I ~ U^(3/2).
// Saturation: I -> Isat(heater). Smooth minimum blends the two regions.
// Parameters fitted to PDF "O'lchash misollari" table (P 3.8.1.1).

export interface VacuumDiodeParams {
  heaterVoltage: number;
  isatA: number; // saturation current, A
  childA: number; // coefficient for I = childA * U^1.5, A/V^1.5
}

export const VACUUM_HEATERS = [5.0, 5.5, 6.0];

export const VACUUM_PARAMS: VacuumDiodeParams[] = [
  { heaterVoltage: 5.0, isatA: 58e-6, childA: 2.2e-6 },
  { heaterVoltage: 5.5, isatA: 290e-6, childA: 4.0e-6 },
  { heaterVoltage: 6.0, isatA: 1150e-6, childA: 4.6e-6 },
];

export function vacuumParamsFor(heaterVoltage: number): VacuumDiodeParams {
  return VACUUM_PARAMS.reduce((best, p) =>
    Math.abs(p.heaterVoltage - heaterVoltage) < Math.abs(best.heaterVoltage - heaterVoltage) ? p : best,
  VACUUM_PARAMS[0]);
}

export function vacuumDiodeCurrent(ua: number, heaterVoltage: number): number {
  if (ua <= 0) return 0; // reverse region: no usable anode current
  const p = vacuumParamsFor(heaterVoltage);
  const x = p.childA * Math.pow(ua, 1.5);
  // smooth minimum of x and Isat: x / sqrt(1 + (x/Isat)^2)
  return x / Math.sqrt(1 + (x / p.isatA) ** 2);
}

export type VacuumRegion = 'reverse' | 'space-charge' | 'saturation';

export function vacuumRegion(ua: number, heaterVoltage: number): VacuumRegion {
  if (ua <= 0) return 'reverse';
  const p = vacuumParamsFor(heaterVoltage);
  const x = p.childA * Math.pow(ua, 1.5);
  return x / p.isatA < 0.6 ? 'space-charge' : 'saturation';
}
