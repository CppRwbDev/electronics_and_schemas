export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface NoiseOptions {
  enabled: boolean;
  seed?: number;
  relative?: number;
  absolute?: number;
  key?: string;
}

export function addNoise(value: number, opts: NoiseOptions): number {
  if (!opts.enabled || !Number.isFinite(value)) return value;
  const seed = (opts.seed ?? 1) * 2654435761 + hashKey(opts.key ?? 'noise');
  const rand = mulberry32(seed);
  const rel = opts.relative ?? 0.002;
  const abs = opts.absolute ?? 0;
  const magnitude = Math.abs(value) * rel + abs;
  if (magnitude === 0) return value;
  return value + (rand() * 2 - 1) * magnitude;
}

function hashKey(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
