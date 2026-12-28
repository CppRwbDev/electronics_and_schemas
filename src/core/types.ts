import type { ComponentType, LazyExoticComponent } from 'react';

export type Lang = 'uz' | 'ru' | 'en';

export interface NoiseSettings {
  enabled: boolean;
  seed: number;
}

export interface LabStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface LabPageProps {
  storage: LabStorage;
  noise: NoiseSettings;
  lang: Lang;
  t: (key: string, params?: Record<string, string | number>) => string;
}

export type LabComponent = ComponentType<LabPageProps> | LazyExoticComponent<ComponentType<LabPageProps>>;

export interface LabManifest {
  id: string;
  order: number;
  available: boolean;
  titleKey: string;
  descriptionKey: string;
  Component?: LabComponent;
}

export interface Terminal {
  id: string;
  label: string;
  x: number;
  y: number;
}

export interface Wire {
  id: string;
  a: string;
  b: string;
}
