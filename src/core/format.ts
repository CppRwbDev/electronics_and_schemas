const PREFIXES: Array<[number, string]> = [
  [1e9, 'G'],
  [1e6, 'M'],
  [1e3, 'k'],
  [1, ''],
  [1e-3, 'm'],
  [1e-6, 'µ'],
  [1e-9, 'n'],
  [1e-12, 'p'],
];

export function formatSI(value: number, unit: string, digits = 3): string {
  if (!Number.isFinite(value)) return `— ${unit}`;
  if (value === 0) return `0 ${unit}`;
  const abs = Math.abs(value);
  for (const [factor, prefix] of PREFIXES) {
    if (abs >= factor || factor === 1e-12) {
      const scaled = value / factor;
      const rounded = Math.abs(scaled) >= 100 ? scaled.toFixed(0) : scaled.toFixed(digits).replace(/\.?0+$/, '');
      return `${rounded} ${prefix}${unit}`;
    }
  }
  return `${value.toExponential(2)} ${unit}`;
}

export function formatOhm(value: number): string {
  return formatSI(value, 'Ω');
}

export function formatVolt(value: number): string {
  return formatSI(value, 'V');
}

export function formatAmpere(value: number): string {
  return formatSI(value, 'A');
}

export function formatMeter(value: number): string {
  return `${value.toFixed(1)} m`;
}
