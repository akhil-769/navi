import { config } from '@/constants/config';

/** Small input validators shared by forms. Each returns an error message or null. */

export function validateEmail(email: string): string | null {
  const v = email.trim();
  if (!v) return 'Please enter your email.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return "That email doesn't look quite right.";
  return null;
}

const MISTYPED: Record<string, string> = {
  'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gmal.com': 'gmail.com', 'gamil.com': 'gmail.com', 'gnail.com': 'gmail.com',
  'gmail.co': 'gmail.com', 'gmail.con': 'gmail.com', 'gmail.cm': 'gmail.com', 'gmaill.com': 'gmail.com', 'gmail.in': 'gmail.com',
  'yaho.com': 'yahoo.com', 'yahooo.com': 'yahoo.com', 'yahoo.con': 'yahoo.com', 'hotmial.com': 'hotmail.com', 'hotmai.com': 'hotmail.com',
  'outlok.com': 'outlook.com', 'outlook.con': 'outlook.com',
};

/** A likely correction for a mistyped email service ("gmial.com"), offered but never applied by itself. */
export function suggestEmail(email: string): string | null {
  const [name, domain] = email.trim().split('@');
  const right = domain && MISTYPED[domain.toLowerCase()];
  return name && right ? `${name}@${right}` : null;
}

const COMMON_PASSWORDS = new Set([
  'password', 'password1', 'password123', '12345678', '123456789', '1234567890', 'qwerty123',
  'qwertyuiop', 'iloveyou', 'abcd1234', '11111111', '00000000', 'india123', 'welcome1', 'navi1234',
]);

/** New passwords: at least 8 characters with a letter and a number, not a common one or the email. */
export function validateNewPassword(password: string, email = ''): string | null {
  if (password.length < 8) return 'Use at least 8 characters.';
  if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) return 'Use at least one letter and one number.';
  if (/^(.)\1+$/.test(password) || COMMON_PASSWORDS.has(password.toLowerCase())) {
    return 'That password is too easy to guess. Please choose another.';
  }
  const name = email.split('@')[0]?.toLowerCase();
  if (name && name.length >= 4 && password.toLowerCase().includes(name)) return "Please don't use your email in your password.";
  return null;
}

/** Logging in: only check something was typed (older accounts may have older passwords). */
export function validatePassword(password: string): string | null {
  if (!password) return 'Please enter your password.';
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

/** Optional short text such as a full name or city: empty is fine; otherwise a single short line. */
export function validateOptionalText(value: string, max: number): string | null {
  const v = value.trim();
  if (!v) return null;
  if (v.length > max) return `Please use ${max} characters or fewer.`;
  return null;
}
