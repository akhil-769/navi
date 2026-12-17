import { config } from '@/constants/config';

/** Small input validators shared by forms. Each returns an error message or null. */

export function validateEmail(email: string): string | null {
  const v = email.trim();
  if (!v) return 'Please enter your email.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return "That email doesn't look quite right.";
  return null;
}

export function validatePassword(password: string): string | null {
  if (password.length < 8) return 'Use at least 8 characters.';
  return null;
}

export function validateName(name: string): string | null {
  const v = name.trim();
  if (!v) return 'Please tell us what to call you.';
  if (v.length > 50) return 'Please use 50 characters or fewer.';
  return null;
}

/** Companion names: 1–30 characters of letters, numbers, spaces and . ' - (any language). */
export function validateCompanionName(name: string): string | null {
  const v = name.trim();
  if (!v) return 'Please give your companion a name.';
  if (v.length > 30) return 'Please use 30 characters or fewer.';
  if (!/^[\p{L}\p{M}\p{N} .'-]+$/u.test(v)) return "Please use only letters, numbers, spaces, and . ' -";
  return null;
}

export function validateAge(ageText: string): string | null {
  if (!/^\d{1,3}$/.test(ageText.trim())) return 'Please enter your age as a number.';
  const age = Number(ageText);
  if (age < config.minimumAge) return `NaVi is currently for adults aged ${config.minimumAge} and over.`;
  if (age > 120) return 'Please enter a valid age.';
  return null;
}
