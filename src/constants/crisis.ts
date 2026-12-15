/**
 * Crisis-support resources shown on the "Get help now" screen and when the companion
 * detects a possible crisis.
 *
 * IMPORTANT: Only add resources you have verified from an official source for the
 * region your users are in. Do not guess phone numbers.
 *
 * Example entry:
 * { name: 'Organisation name', description: 'What they offer', phone: '+00 000 000', url: 'https://…' }
 */
export interface CrisisResource {
  name: string;
  description: string;
  phone?: string;
  url?: string;
}

export const CRISIS_RESOURCES: CrisisResource[] = [
  // Add verified resources for your region here.
];

export const CRISIS_GENERAL_GUIDANCE = [
  'If you are in immediate danger, call your local emergency number now.',
  'Reach out to someone you trust and let them know how you are feeling.',
  'Contact a qualified mental-health professional or a local crisis helpline.',
];

export const CRISIS_LIMITATION =
  'NaVi cannot provide emergency help or contact anyone on your behalf. Automatic detection of difficult moments is not perfect.';
