import { isCountry } from './countries';

/** "Prefiro não informar" is a valid answer. */
export const GENDERS = [
  { value: 'female', label: 'Feminino' },
  { value: 'male', label: 'Masculino' },
  { value: 'non-binary', label: 'Não binário' },
  { value: 'other', label: 'Outro' },
  { value: 'undisclosed', label: 'Prefiro não informar' },
] as const;

export type Gender = (typeof GENDERS)[number]['value'];

/**
 * Data required to start the gamification. It includes health data, so it is only kept in
 * this browser, is never logged, and is not used to suggest training.
 */
export interface GameProfile {
  /** ISO date, YYYY-MM-DD. */
  birthDate: string;
  /** ISO 3166-1 alpha-2 code. */
  country: string;
  gender: Gender;
  weightKg: number;
  heightCm: number;
  /** Null means the runner declared that there are none. */
  conditions: string | null;
}

/** Plausibility limits only, to catch typing mistakes. */
export const LIMITS = {
  age: { min: 10, max: 110 },
  weightKg: { min: 20, max: 300 },
  heightCm: { min: 100, max: 250 },
  conditionsLength: 300,
} as const;

/** Full years on the given day, or null for an invalid date. */
export function ageOn(birthDate: string, today: Date): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate);
  if (!match) return null;
  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(year, month - 1, day);
  if (date.getMonth() !== month - 1 || date.getDate() !== day) return null;
  const hadBirthday =
    today.getMonth() > month - 1 || (today.getMonth() === month - 1 && today.getDate() >= day);
  return today.getFullYear() - year - (hadBirthday ? 0 : 1);
}

/** Accepts a decimal comma or point. Returns null when the text is not a number. */
export function parseDecimal(text: string): number | null {
  const normalized = text.trim().replace(',', '.');
  return /^\d+(\.\d+)?$/.test(normalized) ? Number(normalized) : null;
}

export function isWithin(value: number | null, limit: { min: number; max: number }): boolean {
  return value !== null && value >= limit.min && value <= limit.max;
}

export function isGender(value: unknown): value is Gender {
  return GENDERS.some((gender) => gender.value === value);
}

export function genderLabel(value: Gender): string {
  return GENDERS.find((gender) => gender.value === value)!.label;
}

export function isGameProfile(value: unknown, today: Date): value is GameProfile {
  const profile = value as GameProfile | null;
  return (
    typeof profile?.birthDate === 'string' &&
    isWithin(ageOn(profile.birthDate, today), LIMITS.age) &&
    isCountry(profile.country) &&
    isGender(profile.gender) &&
    typeof profile.weightKg === 'number' &&
    isWithin(profile.weightKg, LIMITS.weightKg) &&
    typeof profile.heightCm === 'number' &&
    isWithin(profile.heightCm, LIMITS.heightCm) &&
    (profile.conditions === null ||
      (typeof profile.conditions === 'string' && profile.conditions.trim() !== ''))
  );
}
