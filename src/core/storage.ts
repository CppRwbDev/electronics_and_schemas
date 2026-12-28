import type { LabStorage, NoiseSettings } from './types';

const PREFIX = 'vel:';

export const localStorageBackend: LabStorage = {
  getItem(key) {
    try {
      return window.localStorage.getItem(PREFIX + key);
    } catch {
      return null;
    }
  },
  setItem(key, value) {
    try {
      window.localStorage.setItem(PREFIX + key, value);
    } catch {
      // storage may be unavailable (private mode); ignore
    }
  },
  removeItem(key) {
    try {
      window.localStorage.removeItem(PREFIX + key);
    } catch {
      // ignore
    }
  },
};

export function createMemoryStorage(initial: Record<string, string> = {}): LabStorage {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => void map.set(key, value),
    removeItem: (key) => void map.delete(key),
  };
}

export function loadJson<T>(storage: LabStorage, key: string, fallback: T): T {
  const raw = storage.getItem(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveJson(storage: LabStorage, key: string, value: unknown): void {
  storage.setItem(key, JSON.stringify(value));
}

export function loadNoiseSettings(storage: LabStorage): NoiseSettings {
  return loadJson<NoiseSettings>(storage, 'noise', { enabled: true, seed: 1 });
}

export function saveNoiseSettings(storage: LabStorage, noise: NoiseSettings): void {
  saveJson(storage, 'noise', noise);
}
