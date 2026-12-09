import type { Lang } from '../i18n/strings';

export const LB_PER_KG = 2.2046226218;
export const KJ_PER_KCAL = 4.184;

export type MassUnit = 'kg' | 'lb';
export type EnergyUnit = 'kcal' | 'kj';

export function kgToLb(kg: number): number {
  return kg * LB_PER_KG;
}

export function lbToKg(lb: number): number {
  return lb / LB_PER_KG;
}

export function kcalToKj(kcal: number): number {
  return kcal * KJ_PER_KCAL;
}

export function kjToKcal(kj: number): number {
  return kj / KJ_PER_KCAL;
}

export function displayMass(kg: number, unit: MassUnit): number {
  return unit === 'lb' ? kgToLb(kg) : kg;
}

export function storageMass(value: number, unit: MassUnit): number {
  return unit === 'lb' ? lbToKg(value) : value;
}

export function displayEnergy(kcal: number, unit: EnergyUnit): number {
  return unit === 'kj' ? kcalToKj(kcal) : kcal;
}

export function storageEnergy(value: number, unit: EnergyUnit): number {
  return unit === 'kj' ? kjToKcal(value) : value;
}

export function formatNumber(n: number, digits: number, lang: Lang): string {
  if (!Number.isFinite(n)) return '—';
  return new Intl.NumberFormat(lang === 'de' ? 'de-DE' : 'en-GB', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(n);
}

export function formatEnergy(kcal: number, unit: EnergyUnit, lang: Lang, digits = 0): string {
  return formatNumber(displayEnergy(kcal, unit), digits, lang);
}

export function parseDecimal(raw: string): number | null {
  const trimmed = raw.trim().replace(',', '.');
  if (!trimmed) return null;
  const value = Number(trimmed);
  return Number.isFinite(value) ? value : null;
}
