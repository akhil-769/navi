/** A pause this long starts a new part of the conversation, marked with the time. */
const PAUSE_MS = 60 * 60 * 1000;

export function needsTimeMark(previous: string | undefined, current: string): boolean {
  return !previous || Date.parse(current) - Date.parse(previous) >= PAUSE_MS;
}

/** "Today, 2:14 pm", "Yesterday, 9:02 am" or "12 Dec, 6:40 pm". */
export function timeMark(iso: string, now = new Date()): string {
  const d = new Date(iso);
  const hours = d.getHours();
  const time = `${hours % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')} ${hours < 12 ? 'am' : 'pm'}`;
  const dayStart = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((dayStart(now) - dayStart(d)) / 86_400_000);
  if (days <= 0) return `Today, ${time}`;
  if (days === 1) return `Yesterday, ${time}`;
  const month = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()];
  return `${d.getDate()} ${month}, ${time}`;
}
