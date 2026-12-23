/** Date helpers. All "day" values use the phone's local calendar date. */

/** Returns YYYY-MM-DD for the given date in local time. */
export function toLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function timeOfDayGreeting(date: Date = new Date()): string {
  const h = date.getHours();
  if (h < 5) return 'Hello';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export type DayPart = 'morning' | 'afternoon' | 'evening' | 'night';

export function dayPart(date: Date = new Date()): DayPart {
  const h = date.getHours();
  if (h < 5 || h >= 22) return 'night';
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}

/** A gentle opening question under the greeting. */
export function greetingQuestion(date: Date = new Date()): string {
  const part = dayPart(date);
  if (part === 'morning') return 'How are you feeling this morning?';
  if (part === 'night') return 'How was today for you?';
  return 'How has your day been?';
}

export function formatLongDate(date: Date = new Date()): string {
  return date.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
}

/** Stable small hash of a string, used to pick daily content deterministically. */
export function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** "Mon, 14 Dec" for a YYYY-MM-DD key, read as a local date (not UTC). */
export function formatEntryDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
}

/** "21:00" → "9:00 PM" (uses the phone's 12/24-hour style where supported). */
export function formatTime(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

/** YYYY-MM-DD of the Monday that starts this local week. */
export function weekStartKey(date: Date = new Date()): string {
  const daysSinceMonday = (date.getDay() + 6) % 7;
  return toLocalDateKey(new Date(date.getFullYear(), date.getMonth(), date.getDate() - daysSinceMonday));
}
