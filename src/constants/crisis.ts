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

// India. Checked on 17 Dec 2026 against official Government of India sources:
// - 112: Ministry of Home Affairs, Emergency Response Support System (mha.gov.in, 112.gov.in)
// - Tele-MANAS: Ministry of Health and Family Welfare press releases (pib.gov.in, PRID 2022057 and
//   1866498) and DGHS (dghs.mohfw.gov.in). The older KIRAN line (1800-599-0019) was merged into
//   Tele-MANAS in Feb 2024, so it is deliberately not listed.
// Re-check these before each release.
export const CRISIS_RESOURCES: CrisisResource[] = [
  {
    name: 'Emergency: 112',
    description:
      "India's single emergency number for police, ambulance and fire. Call if you or someone else is in immediate danger.",
    phone: '112',
    url: 'https://112.gov.in',
  },
  {
    name: 'Tele-MANAS (Government of India)',
    description:
      'Free, confidential mental-health support from trained counsellors, 24 hours a day, in many Indian languages. Also reachable on 1-800-891-4416.',
    phone: '14416',
    url: 'https://telemanas.mohfw.gov.in/home',
  },
];

export const CRISIS_GENERAL_GUIDANCE = [
  'If you are in immediate danger, call 112 now.',
  'Reach out to someone you trust and let them know how you are feeling.',
  'Talk to a counsellor at Tele-MANAS (14416, free, 24×7) or a qualified mental-health professional.',
];

export const CRISIS_LIMITATION =
  'NaVi cannot provide emergency help or contact anyone on your behalf. Automatic detection of difficult moments is not perfect.';
