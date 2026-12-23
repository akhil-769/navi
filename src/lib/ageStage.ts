/** Broad life stages used to tailor suggestions. Only the stage is used, never the exact age. */
export type AgeStage = 'young' | 'adult' | 'midlife' | 'senior';

export function ageStage(age: number | null | undefined): AgeStage | null {
  if (typeof age !== 'number' || !Number.isFinite(age) || age < 18) return null;
  if (age < 25) return 'young';
  if (age < 40) return 'adult';
  if (age < 60) return 'midlife';
  return 'senior';
}
