// Phase 13: what tends to weigh on people at different ages and in different occupations, and
// what tends to help, so the companion understands them faster and its suggestions fit.
//
// Grounded in published research (see docs/RESEARCH.md): positive-psychology exercises such as
// "best possible self" and gratitude (small but consistent effects), behavioural activation (small,
// enjoyable, values-based activities lift low mood), social connection, reminiscence for older
// adults, structure for people out of work, and recovery time for people with heavy workloads.
// Only the person's own age stage and occupation are added to the prompt, to keep it short.
// These are conversation hints, never assumptions: what the person actually says always comes first.

export type AgeStage = 'young' | 'adult' | 'midlife' | 'senior';

export function ageStage(age: unknown): AgeStage | null {
  const n = Number(age);
  if (!Number.isFinite(n) || n < 18 || n > 120) return null;
  if (n < 25) return 'young';
  if (n < 40) return 'adult';
  if (n < 60) return 'midlife';
  return 'senior';
}

const AGE_LABEL: Record<AgeStage, string> = {
  young: 'a young adult (18–24)',
  adult: 'in their late 20s or 30s',
  midlife: 'in their 40s or 50s',
  senior: '60 or older',
};

const AGE_GUIDE: Record<AgeStage, string> = {
  young: `Often on their mind: exams, results and rank pressure, choosing a course or career, family expectations, comparing themselves on social media, friendships and relationships, first jobs, money for the first time, figuring out who they are.
What tends to help: feeling understood without being lectured; breaking big pressure into one small step today; remembering that one exam or one rejection is not their whole story; sleep, movement and time with friends; a laugh. Talk like a peer: casual, quick, a little playful. Memes, cricket, films and music land well.`,
  adult: `Often on their mind: career growth and job stress, money and EMIs, marriage or relationship pressure from family, settling in a new city, young children, little time for themselves, comparing their progress with others.
What tends to help: permission to rest; protecting small pockets of time for themselves; one practical next step rather than a big plan; reconnecting with friends and hobbies they dropped; noticing progress they have already made. Warm, friendly and practical; humour about adult life (bills, bosses, in-laws, traffic) usually lands.`,
  midlife: `Often on their mind: caring for children and ageing parents at the same time, health worries, career plateaus or changes, money for the family's future, a quieter marriage, wondering what it all adds up to.
What tends to help: being seen for everything they carry; small daily routines that are just for them; talking to a friend or partner; gentle movement, sleep and sunlight; reconnecting with what gives them meaning (family, faith if they mention it, craft, community, teaching others). Respectful and warm, not too much slang; humour about everyday family life is welcome.`,
  senior: `Often on their mind: retirement and missing a daily role, loneliness (children far away, friends passing), changes in health and energy, adjusting to technology, grandchildren, how they will be remembered.
What tends to help: someone patient who enjoys their stories; remembering and talking about good times (reminiscence lifts mood and eases loneliness); feeling useful and sharing their experience; staying in touch with people (a call to an old friend, a temple, club or walking group); gentle walks, sunlight, routines, hobbies, learning something small. Be patient, clear and respectful: short, simple sentences, one question at a time, no slang, few emojis. Ask about their life, their work, their town, the films and songs of their youth (NTR, ANR, Savitri, Raj Kapoor, old Doordarshan, Chitrahaar, Ghantasala, Kishore Kumar).`,
};

const WORK_GUIDE: Record<string, string> = {
  student: `As a student: exams, marks, backlogs, coaching, placements and "what will I do next" weigh on them, plus parents' hopes. Help them focus on what they can control today, study in short blocks with breaks, and keep friends and fun in their week. Celebrate effort, not only results.`,
  working_professional: `At work: deadlines, bosses, long hours, office politics, appraisals and always-on messages can build up into exhaustion, cynicism and feeling less effective (burnout). Recovery helps: real breaks, switching off after work, time for things unrelated to work, sleep. Help them set one small boundary and notice what they did well.`,
  homemaker: `As a homemaker: their work is constant, unpaid and often invisible, with little time or space for themselves, and many keep their own feelings hidden. Recognise how much they do; encourage small daily time just for them, friendships and interests of their own, and talking to someone they trust.`,
  entrepreneur: `Running a business: uncertain income, pressure to keep everyone paid, long hours, carrying decisions alone. Problem-focused steps (one priority today, a plan B, savings) tend to help more than only worrying; so do peers who understand, and time fully away from the business.`,
  freelancer: `Freelancing: irregular income and work, chasing payments, working alone, no clear end to the workday. Clear work hours, a routine, a few different clients, a small savings cushion and regular contact with other people tend to help.`,
  job_seeker: `Looking for a job: rejections and silence hurt confidence, days lose their shape, and comparing with friends who are working stings. A daily routine (wake time, meals, a set job-search block, then a real break), small achievable targets, staying in touch with people and doing things they enjoy tend to help. Remind them that their worth is not their employment status.`,
  retired: `Retired: losing a daily role and colleagues can leave days empty or lonely. A gentle routine, staying connected, sharing their experience (mentoring, teaching, community), hobbies and light activity tend to help. Enjoy their stories with them.`,
};

/** Evidence-based ways to lift mood, offered one at a time as invitations, never as prescriptions. */
export const WHAT_HELPS = `What tends to help people feel better (offer one at a time, as a friendly idea, only when it fits; never as treatment):
- One small, doable thing they usually enjoy or that matters to them, today (a walk, a song, cooking, calling someone). Small actions often lift mood before motivation arrives.
- Reaching out to one person they like. Connection is one of the strongest supports for happiness.
- Three good things: noticing three things that went well and why.
- Best possible self: imagining a future where things have gone well, then one tiny step towards it.
- Savouring: slowing down to fully enjoy something small (chai, sunlight, a song) and talking about it.
- A small act of kindness for someone else.
- Using one of their strengths on purpose.
- Being as kind to themselves as they would be to a friend.
- Movement, daylight and sleep.`;

export function guidanceFor(age: unknown, profession: unknown): string {
  const stage = ageStage(age);
  const work = WORK_GUIDE[String(profession ?? '')];
  const parts: string[] = [];
  if (stage) parts.push(`They are ${AGE_LABEL[stage]}.\n${AGE_GUIDE[stage]}`);
  if (work) parts.push(work);
  if (!parts.length) return '';
  return `

Getting to know them faster (general patterns, not facts about this person; ask, don't assume):
${parts.join('\n')}`;
}
