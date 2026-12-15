import type { Profession } from '@/types';

/**
 * Controlled set of safe, small daily activities.
 * `for` limits a template to certain professions; omit it to make it available to everyone.
 * Never add anything medical, risky or that assumes a health condition.
 */
export interface ActivityTemplate {
  id: string;
  text: string;
  icon: string;
  for?: Profession[];
  /** Optional interest tag that makes this activity slightly more likely to be picked. */
  interest?: string;
}

export const ACTIVITY_TEMPLATES: ActivityTemplate[] = [
  { id: 'walk-10', text: 'Take a short 10-minute walk.', icon: 'walk-outline', interest: 'Fitness' },
  { id: 'water', text: 'Drink a glass of water.', icon: 'water-outline' },
  { id: 'screen-break', text: 'Spend five minutes away from your screen.', icon: 'phone-portrait-outline' },
  { id: 'gratitude', text: 'Write down one thing you appreciated today.', icon: 'create-outline', interest: 'Writing' },
  { id: 'contact-friend', text: 'Send a message to someone you enjoy talking to.', icon: 'chatbubbles-outline' },
  { id: 'breathe', text: 'Take five slow, deep breaths.', icon: 'leaf-outline', interest: 'Mindfulness' },
  { id: 'stretch', text: 'Do a gentle two-minute stretch.', icon: 'body-outline', interest: 'Fitness' },
  { id: 'window', text: 'Look out of a window for a minute and notice three things.', icon: 'eye-outline', interest: 'Nature' },
  { id: 'song', text: 'Listen to a song you love, without doing anything else.', icon: 'musical-notes-outline', interest: 'Music' },
  { id: 'tidy-space', text: 'Tidy one small space around you.', icon: 'sparkles-outline' },
  { id: 'outside', text: 'Step outside for a few minutes of fresh air.', icon: 'sunny-outline', interest: 'Nature' },
  { id: 'read-pages', text: 'Read a few pages of something you enjoy.', icon: 'book-outline', interest: 'Reading' },
  { id: 'doodle', text: 'Doodle or sketch anything for five minutes.', icon: 'brush-outline', interest: 'Art' },
  { id: 'kind-note', text: 'Write one kind sentence to yourself.', icon: 'heart-outline' },
  { id: 'plan-tomorrow', text: 'Note down one small thing you want to do tomorrow.', icon: 'list-outline' },
  { id: 'healthy-snack', text: 'Enjoy a piece of fruit or a snack you like, slowly.', icon: 'nutrition-outline', interest: 'Cooking' },
  { id: 'posture', text: 'Relax your shoulders and unclench your jaw.', icon: 'happy-outline' },
  { id: 'photo', text: 'Take a photo of something that catches your eye.', icon: 'camera-outline', interest: 'Travel' },

  // Students
  { id: 'study-desk', text: 'Organise your study desk.', icon: 'file-tray-outline', for: ['student'] },
  { id: 'study-break', text: 'After a study session, take a 5-minute break away from books.', icon: 'timer-outline', for: ['student'] },
  { id: 'study-goal', text: 'Pick one small study goal for today.', icon: 'flag-outline', for: ['student'] },

  // Working professionals
  { id: 'work-desk', text: 'Clear one thing off your desk or to-do list.', icon: 'checkbox-outline', for: ['working_professional'] },
  { id: 'work-break', text: 'Take a short break between tasks and stand up.', icon: 'cafe-outline', for: ['working_professional'] },
  { id: 'work-boundary', text: 'Choose a time today to stop checking work messages.', icon: 'moon-outline', for: ['working_professional'] },

  // Homemakers
  { id: 'home-me-time', text: 'Set aside ten minutes just for yourself.', icon: 'cafe-outline', for: ['homemaker'] },
  { id: 'home-music', text: 'Put on music you like while doing a household task.', icon: 'musical-note-outline', for: ['homemaker'] },
  { id: 'home-sit', text: 'Sit down with a warm drink and do nothing for five minutes.', icon: 'cafe-outline', for: ['homemaker'] },
];
