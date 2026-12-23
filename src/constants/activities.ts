import type { AgeStage } from '@/lib/ageStage';
import type { GoalId, Profession } from '@/types';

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
  /** Personal goals this step supports; matching goals make it more likely to be picked. */
  goals?: GoalId[];
  /** Limits a template to certain life stages (18–24, 25–39, 40–59, 60+); omit for everyone. */
  ages?: AgeStage[];
}

export const ACTIVITY_TEMPLATES: ActivityTemplate[] = [
  { id: 'walk-10', text: 'Take a short 10-minute walk.', icon: 'walk-outline', interest: 'Fitness', goals: ['stress', 'sleep'] },
  { id: 'water', text: 'Drink a glass of water.', icon: 'water-outline' },
  { id: 'screen-break', text: 'Spend five minutes away from your screen.', icon: 'phone-portrait-outline', goals: ['focus', 'overthinking'] },
  { id: 'gratitude', text: 'Write down one thing you appreciated today.', icon: 'create-outline', interest: 'Writing', goals: ['positivity'] },
  { id: 'contact-friend', text: 'Send a message to someone you enjoy talking to.', icon: 'chatbubbles-outline', goals: ['communication'] },
  { id: 'breathe', text: 'Take five slow, deep breaths.', icon: 'leaf-outline', interest: 'Mindfulness', goals: ['stress', 'overthinking'] },
  { id: 'stretch', text: 'Do a gentle two-minute stretch.', icon: 'body-outline', interest: 'Fitness', goals: ['stress'] },
  { id: 'window', text: 'Look out of a window for a minute and notice three things.', icon: 'eye-outline', interest: 'Nature', goals: ['overthinking'] },
  { id: 'song', text: 'Listen to a song you love, without doing anything else.', icon: 'musical-notes-outline', interest: 'Music' },
  { id: 'tidy-space', text: 'Tidy one small space around you.', icon: 'sparkles-outline', goals: ['routine'] },
  { id: 'outside', text: 'Step outside for a few minutes of fresh air.', icon: 'sunny-outline', interest: 'Nature' },
  { id: 'read-pages', text: 'Read a few pages of something you enjoy.', icon: 'book-outline', interest: 'Reading' },
  { id: 'doodle', text: 'Doodle or sketch anything for five minutes.', icon: 'brush-outline', interest: 'Art' },
  { id: 'kind-note', text: 'Write one kind sentence to yourself.', icon: 'heart-outline', goals: ['confidence', 'positivity'] },
  { id: 'plan-tomorrow', text: 'Note down one small thing you want to do tomorrow.', icon: 'list-outline', goals: ['routine', 'focus'] },
  { id: 'healthy-snack', text: 'Enjoy a piece of fruit or a snack you like, slowly.', icon: 'nutrition-outline', interest: 'Cooking' },
  { id: 'posture', text: 'Relax your shoulders and unclench your jaw.', icon: 'happy-outline', goals: ['stress'] },
  { id: 'photo', text: 'Take a photo of something that catches your eye.', icon: 'camera-outline', interest: 'Travel' },

  // Students
  { id: 'study-desk', text: 'Organise your study desk.', icon: 'file-tray-outline', for: ['student'] },
  { id: 'study-break', text: 'After a study session, take a 5-minute break away from books.', icon: 'timer-outline', for: ['student'] },
  { id: 'study-goal', text: 'Pick one small study goal for today.', icon: 'flag-outline', for: ['student'], goals: ['focus'] },

  // Working professionals
  { id: 'work-desk', text: 'Clear one thing off your desk or to-do list.', icon: 'checkbox-outline', for: ['working_professional'] },
  { id: 'work-break', text: 'Take a short break between tasks and stand up.', icon: 'cafe-outline', for: ['working_professional'] },
  { id: 'work-boundary', text: 'Choose a time today to stop checking work messages.', icon: 'moon-outline', for: ['working_professional'], goals: ['sleep', 'stress'] },

  // Homemakers
  { id: 'home-me-time', text: 'Set aside ten minutes just for yourself.', icon: 'cafe-outline', for: ['homemaker'] },
  { id: 'home-music', text: 'Put on music you like while doing a household task.', icon: 'musical-note-outline', for: ['homemaker'] },
  { id: 'home-sit', text: 'Sit down with a warm drink and do nothing for five minutes.', icon: 'cafe-outline', for: ['homemaker'] },

  // Everyone: steps tied to personal goals
  { id: 'proud-moment', text: 'Write down one thing you did well recently.', icon: 'ribbon-outline', goals: ['confidence'] },
  { id: 'say-hello', text: 'Start one small conversation today, even just a hello.', icon: 'chatbubble-outline', goals: ['communication', 'confidence'] },
  { id: 'listen-fully', text: 'In one conversation today, just listen without planning your reply.', icon: 'ear-outline', goals: ['communication'] },
  { id: 'single-task', text: 'Do one task for 20 minutes with your phone in another room.', icon: 'timer-outline', goals: ['focus'] },
  { id: 'wind-down', text: 'Put your phone away 30 minutes before bed tonight.', icon: 'moon-outline', goals: ['sleep'] },
  { id: 'same-wake', text: 'Pick a wake-up time for tomorrow and set a gentle alarm.', icon: 'alarm-outline', goals: ['sleep', 'routine'] },
  { id: 'worry-time', text: 'Write your worries down for five minutes, then close the notebook.', icon: 'journal-outline', goals: ['overthinking', 'stress'] },
  { id: 'three-good', text: 'Before bed, notice three good things from today.', icon: 'sunny-outline', goals: ['positivity', 'sleep'] },
  { id: 'morning-anchor', text: 'Start your day with the same small habit, like water or a stretch.', icon: 'sunny-outline', goals: ['routine'] },

  // Entrepreneurs
  { id: 'biz-one-thing', text: 'Choose the one business task that matters most today and start there.', icon: 'flag-outline', for: ['entrepreneur'], goals: ['focus'] },
  { id: 'biz-win', text: 'Note one win from this week, however small.', icon: 'trophy-outline', for: ['entrepreneur'], goals: ['confidence', 'positivity'] },
  { id: 'biz-offline', text: 'Take a 15-minute break from business messages.', icon: 'notifications-off-outline', for: ['entrepreneur'], goals: ['stress'] },

  // Freelancers
  { id: 'free-hours', text: 'Decide what time your work ends today.', icon: 'time-outline', for: ['freelancer'], goals: ['routine', 'sleep'] },
  { id: 'free-outside', text: 'Work from a different spot for an hour, or step out for a while.', icon: 'cafe-outline', for: ['freelancer'] },
  { id: 'free-portfolio', text: 'Add one small thing to your portfolio or notes.', icon: 'folder-open-outline', for: ['freelancer'], goals: ['confidence'] },

  // Job seekers
  { id: 'job-one-app', text: 'Send one application, or improve one line of your CV.', icon: 'document-text-outline', for: ['job_seeker'], goals: ['focus'] },
  { id: 'job-strength', text: 'Write down three strengths you would mention in an interview.', icon: 'star-outline', for: ['job_seeker'], goals: ['confidence'] },
  { id: 'job-break', text: 'Take a full break from job sites for an hour today.', icon: 'leaf-outline', for: ['job_seeker'], goals: ['stress', 'overthinking'] },
  { id: 'job-reach-out', text: 'Message one person in the field you are interested in.', icon: 'paper-plane-outline', for: ['job_seeker'], goals: ['communication'] },

  // Retired
  { id: 'ret-call', text: 'Call someone you have not spoken to in a while.', icon: 'call-outline', for: ['retired'], goals: ['communication'] },
  { id: 'ret-learn', text: 'Learn one new small thing today: a word, a recipe, a fact.', icon: 'bulb-outline', for: ['retired'] },
  { id: 'ret-walk', text: 'Take a gentle walk at a pace that feels comfortable.', icon: 'walk-outline', for: ['retired'] },

  // Life stages (Phase 13): small steps that fit where people are in life
  { id: 'young-mute', text: 'Mute one account that leaves you feeling worse about yourself.', icon: 'eye-off-outline', ages: ['young'], goals: ['positivity', 'overthinking'] },
  { id: 'young-friend', text: 'Make a plan with a friend, even just chai or a call this week.', icon: 'people-outline', ages: ['young'], goals: ['communication'] },
  { id: 'young-not-whole-story', text: 'Write one thing you are proud of that has nothing to do with marks or rank.', icon: 'ribbon-outline', ages: ['young'], goals: ['confidence'] },
  { id: 'adult-pocket', text: 'Protect 20 minutes today that are only for you.', icon: 'hourglass-outline', ages: ['adult', 'midlife'], goals: ['stress', 'routine'] },
  { id: 'adult-old-hobby', text: 'Spend 15 minutes on a hobby you used to love.', icon: 'color-palette-outline', ages: ['adult', 'midlife'], goals: ['positivity'] },
  { id: 'adult-progress', text: 'Write down one way you have grown in the last year.', icon: 'trending-up-outline', ages: ['adult'], goals: ['confidence'] },
  { id: 'mid-just-you', text: 'Ask someone at home to take over one task so you can rest.', icon: 'hand-left-outline', ages: ['midlife'], goals: ['stress'] },
  { id: 'mid-meaning', text: 'Share something you know well with a younger person.', icon: 'school-outline', ages: ['midlife', 'senior'], goals: ['positivity', 'communication'] },
  { id: 'senior-story', text: 'Tell someone a story from when you were young.', icon: 'book-outline', ages: ['senior'], goals: ['communication', 'positivity'] },
  { id: 'senior-photos', text: 'Look through old photos and enjoy one good memory.', icon: 'images-outline', ages: ['senior'], goals: ['positivity'] },
  { id: 'senior-sun', text: 'Sit in the morning sunlight for ten minutes.', icon: 'sunny-outline', ages: ['senior'], goals: ['sleep', 'routine'] },
  { id: 'senior-group', text: 'Join a walk, a temple visit, a club or a neighbour for a chat today.', icon: 'people-circle-outline', ages: ['senior'], goals: ['communication'] },
  { id: 'senior-old-song', text: 'Listen to a favourite song from your younger days.', icon: 'musical-notes-outline', ages: ['senior'], interest: 'Music' },
];
