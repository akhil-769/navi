// NaVi companion-chat Edge Function (runs on Supabase, never in the app).
//
// Flow: verify the user → validate input → rate-limit → check for crisis language →
// load conversation context → call the AI provider → save both messages → reply.
//
// Replies can be streamed: send { stream: true } and the reply arrives as server-sent events
// ({type:'delta', text} … then {type:'done', …} or {type:'error', …}), so the app can show it
// as it is written. Without `stream` the whole reply comes back as one JSON object.
// Either way, messages are only saved once the complete reply exists.
//
// Secrets (set in Supabase, never in the app):
//   AI_API_KEY   key for an OpenAI-compatible chat API (Groq, OpenRouter, etc.)
//   AI_BASE_URL  e.g. https://api.groq.com/openai/v1
//   AI_MODEL     a model id from your provider's model list
//   AI_FALLBACK_MODEL  optional: a second model to use when the first is busy (on Groq this is
//                      chosen automatically, because each Groq model has its own free limit)
// Supabase provides SUPABASE_URL and the secret/service-role key automatically.

import { createClient } from 'npm:@supabase/supabase-js@2';
import {
  clip,
  personContext,
  safeCompanionName,
  safeHumor,
  safeCheckIn,
  safeStyle,
  systemPrompt,
  type ProfileContext,
  type TodayCheckIn,
} from './prompt.ts';
import { personalityStable, personalityTurn, safeTone } from './personality.ts';
import { extractionMessages, memoryContext, parseMemories, worthChecking, type Memory } from './memory.ts';

const MAX_MESSAGE_LENGTH = 2000;
const CONTEXT_MESSAGES = 14; // recent turns sent to the AI: enough for flow, small enough to stay fast
const RATE_LIMIT_PER_MINUTE = 8;
const RATE_LIMIT_PER_DAY = 150;
const AI_TIMEOUT_MS = 25_000; // whole reply, non-streamed
const AI_STREAM_TIMEOUT_MS = 60_000; // whole reply, streamed
const CONTEXT_CHARS = 5000; // and never more than this much text, oldest dropped first
// Room for a story or a game turn. Telugu, Hindi and other Indian scripts need about twice the tokens.
const MAX_REPLY_TOKENS = 420;
const MAX_REPLY_TOKENS_INDIC = 750;
const MAX_BUSY_WAIT_MS = 6_000; // longest pause before trying again when every model is busy

// Phrases that suggest possible crisis. Detection is never perfect: the system prompt above is a
// second layer, and the app always offers the "Get help now" screen.
const CRISIS_PATTERN = new RegExp(
  [
    'kill(ing)? myself',
    'suicid\\w*',
    'end(ing)? (it all|my life|my own life)',
    'take my (own )?life',
    '(want|wanted|going) to die',
    'wanna die',
    "don'?t want to (live|be alive|exist|wake up)",
    'better off dead',
    'self[- ]?harm\\w*',
    '(hurt|hurting|harm|harming|cut|cutting) myself',
    'no reason to live',
    'overdose',
    'no (point|reason) (in )?(living|going on)',
    "can'?t go on (living|anymore)",
  ].join('|'),
  'i',
);

// The same in Hindi and Hinglish (Roman script), since NaVi replies in the user's language.
const CRISIS_PATTERN_HI = new RegExp(
  [
    // Hinglish
    'khud ?kush[iy]',
    'a+tma ?hatya',
    'suicide (kar|karna|karunga|karungi|kar lunga|kar lungi)',
    '(marna|mar jana|mar jaana|mar jaun|mar jaunga|mar jaungi) (chahta|chahti|chahata|hai|hoon|hu)',
    '(jeena|jina|jeene|jine) (nahi|nahin|nhi) (chahta|chahti|hai)',
    '(jeene|jine) ka (mann|man|koi matlab|matlab) (nahi|nahin|nhi)',
    '(khud|apne aap) ko (khatam|maar|mar|hurt|nuksan|nuksaan|chot)',
    '(zindagi|jindagi) (khatam|khtm) (karna|kar)',
    // Devanagari
    'आत्महत्या',
    'खुदकुशी',
    'ख़ुदकुशी',
    'मरना चाहत',
    'मर जाना चाहत',
    'मर जाऊं',
    'मर जाऊँ',
    'जीना नहीं चाहत',
    'जीने का (मन|मतलब) नहीं',
    '(खुद|ख़ुद|अपने आप) को (खत्म|ख़त्म|मार|नुकसान|चोट)',
    '(ज़िंदगी|जिंदगी|ज़िन्दगी|जिन्दगी) (खत्म|ख़त्म)',
  ].join('|'),
  'i',
);

// Shown (with the English reply below it) when the crisis language was in Hindi or Hinglish.
const CRISIS_REPLY_HI =
  'मुझे बहुत दुख है कि आप इतना दर्द महसूस कर रहे हैं, और अच्छा हुआ कि आपने बताया। आपकी सुरक्षा सबसे ज़रूरी है। ' +
  'अगर आप खतरे में हैं, तो अभी 112 पर कॉल करें। Tele-MANAS पर 14416 पर कॉल करके आप किसी प्रशिक्षित काउंसलर से ' +
  'बात कर सकते हैं: मुफ़्त, 24 घंटे। किसी भरोसेमंद व्यक्ति को भी बताइए कि आप कैसा महसूस कर रहे हैं। ' +
  'NaVi एक AI है, यह किसी को कॉल नहीं कर सकता और आपातकालीन मदद नहीं दे सकता। आप अकेले नहीं हैं।';

const CRISIS_REPLY =
  "I'm really sorry you're feeling this much pain right now, and I'm glad you told me. Your safety matters most. " +
  'If you might act on these thoughts or you are in danger, please call 112 (emergency) right now. ' +
  'You can also talk to a trained counsellor at Tele-MANAS by calling 14416, free and any time of day. ' +
  'Please reach out to someone you trust and let them know how you are feeling. ' +
  "I'm an AI, so I can't call anyone or provide emergency help, " +
  "but you don't have to go through this alone. Tap \"Get help now\" for support options.";

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

type ErrorCode =
  | 'unauthorized'
  | 'invalid_input'
  | 'not_found'
  | 'rate_limited'
  | 'ai_not_configured'
  | 'ai_unavailable'
  | 'server_error';

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
}

function fail(status: number, error: ErrorCode, message: string): Response {
  return json(status, { error, message });
}

function serviceKey(): string | undefined {
  // New projects: SUPABASE_SECRET_KEYS is a JSON object of named secret keys.
  const keys = Deno.env.get('SUPABASE_SECRET_KEYS');
  if (keys) {
    try {
      const parsed = JSON.parse(keys) as Record<string, string>;
      if (parsed.default) return parsed.default;
    } catch {
      /* fall through to the legacy variable */
    }
  }
  return Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Removes hidden reasoning some models include, and trims. */
function cleanReply(text: string): string {
  return text.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
}

/**
 * While streaming: the part of the reply that is safe to show so far. Hides <think> blocks,
 * including one that is still open, and holds back a half-received "<think>" tag.
 */
function visibleSoFar(raw: string): string {
  let v = raw.replace(/<think>[\s\S]*?<\/think>/gi, '');
  const open = v.search(/<think>/i);
  if (open >= 0) v = v.slice(0, open);
  for (let k = Math.min(6, v.length); k > 0; k--) {
    if ('<think>'.startsWith(v.slice(-k).toLowerCase())) {
      v = v.slice(0, -k);
      break;
    }
  }
  return v.trimStart();
}

type ChatTurn = { role: string; content: string };

/**
 * Some models (gpt-oss, Qwen 3) think silently before answering, and that thinking uses up the reply's
 * token limit: with a small limit nothing is left for the answer. Give those room
 * to think, and ask gpt-oss to keep it short (which is also faster). Other models may reject that setting,
 * so it is not sent.
 */
function modelOptions(model: string, maxTokens: number): Record<string, unknown> {
  if (/gpt-oss/i.test(model)) return { reasoning_effort: 'low', max_tokens: maxTokens + 400 };
  if (/qwen-?3/i.test(model)) return { max_tokens: maxTokens + 1000 };
  return { max_tokens: maxTokens };
}

/**
 * The models to try, in order. Free plans limit each model separately, so when the first one is busy
 * the next can usually answer straight away.
 */
function modelList(baseUrl: string, model: string): string[] {
  const chosen = Deno.env.get('AI_FALLBACK_MODEL')?.trim();
  if (chosen) return chosen === model ? [model] : [model, chosen];
  if (!/\bgroq\.com$/i.test(new URL(baseUrl).hostname)) return [model];
  return [model, /gpt-oss-20b/i.test(model) ? 'openai/gpt-oss-120b' : 'openai/gpt-oss-20b'];
}

/** How long the provider asks us to wait, if it says so. */
function retryAfterMs(res: Response): number {
  const seconds = Number(res.headers.get('retry-after'));
  return Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : 2000;
}

interface AIOptions {
  maxTokens?: number;
  temperature?: number;
  timeoutMs?: number;
  /** Background work: uses the second model first and never waits, so it can't slow the chat down. */
  background?: boolean;
}

/** Starts a chat-completions request and returns once a provider model has accepted it. */
async function startAI(
  messages: ChatTurn[],
  stream: boolean,
  options: AIOptions = {},
): Promise<{ res: Response; finish: () => void }> {
  const apiKey = Deno.env.get('AI_API_KEY');
  const baseUrl = (Deno.env.get('AI_BASE_URL') ?? '').replace(/\/+$/, '');
  const model = Deno.env.get('AI_MODEL');
  if (!apiKey || !baseUrl || !model) throw new Error('not_configured');

  const controller = new AbortController();
  const timeout = options.timeoutMs ?? (stream ? AI_STREAM_TIMEOUT_MS : AI_TIMEOUT_MS);
  const timer = setTimeout(() => controller.abort(), timeout);
  const finish = () => clearTimeout(timer);
  const models = modelList(baseUrl, model);
  if (options.background) models.reverse();
  try {
    let failure = 'provider_error';
    for (let round = 0; round < 2; round++) {
      let wait = Infinity;
      for (const name of models) {
        const res = await fetch(`${baseUrl}/chat/completions`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: name,
            messages,
            ...modelOptions(name, options.maxTokens ?? MAX_REPLY_TOKENS),
            temperature: options.temperature ?? 0.8,
            stream,
          }),
          signal: controller.signal,
        });
        if (res.ok) return { res, finish };
        // Log status and model only: never log message content.
        console.error(`AI provider returned HTTP ${res.status} (${name})`);
        await res.body?.cancel();
        if (res.status === 429) {
          failure = 'provider_rate_limited';
          wait = Math.min(wait, retryAfterMs(res));
        } else if (res.status === 401 || res.status === 403) {
          throw new Error('provider_error'); // a bad key fails for every model
        }
      }
      // Everything was busy: if it frees up in a few seconds, wait for it instead of giving up.
      if (options.background || wait > MAX_BUSY_WAIT_MS) break;
      await new Promise((r) => setTimeout(r, wait));
    }
    throw new Error(failure);
  } catch (e) {
    finish();
    throw e;
  }
}

/** The newest messages that fit, oldest dropped first, starting with something the person said. */
function recentContext(history: ChatTurn[]): ChatTurn[] {
  const kept: ChatTurn[] = [];
  let size = 0;
  for (const m of [...history].reverse()) {
    size += m.content.length;
    if (kept.length >= 2 && size > CONTEXT_CHARS) break;
    kept.unshift(m);
  }
  while (kept.length && kept[0].role !== 'user') kept.shift();
  return kept;
}

const INDIC_SCRIPT = /[\u0900-\u0DFF]/;

async function callAI(messages: ChatTurn[], options?: AIOptions): Promise<string> {
  const { res, finish } = await startAI(messages, false, options);
  try {
    const data = await res.json();
    const reply = cleanReply(String(data?.choices?.[0]?.message?.content ?? ''));
    if (!reply) throw new Error('empty_reply');
    return reply;
  } finally {
    finish();
  }
}

/** Reads an OpenAI-style event stream, calling onText with each newly visible piece. Returns the full reply. */
async function readAIStream(res: Response, onText: (text: string) => void): Promise<string> {
  const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '';
  let raw = '';
  let shown = '';
  let finished = false;
  while (!finished) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += value;
    let newline: number;
    while ((newline = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, newline).trim();
      buffer = buffer.slice(newline + 1);
      if (!line.startsWith('data:')) continue;
      const data = line.slice(5).trim();
      if (data === '[DONE]') {
        finished = true;
        break;
      }
      let chunk: { error?: unknown; choices?: { delta?: { content?: unknown }; finish_reason?: unknown }[] };
      try {
        chunk = JSON.parse(data);
      } catch {
        continue;
      }
      if (chunk.error) throw new Error('provider_error');
      const choice = chunk.choices?.[0];
      const piece = choice?.delta?.content;
      if (typeof piece === 'string' && piece) {
        raw += piece;
        const visible = visibleSoFar(raw);
        if (visible.length > shown.length && visible.startsWith(shown)) {
          onText(visible.slice(shown.length));
          shown = visible;
        }
      }
      if (choice?.finish_reason) finished = true;
    }
  }
  await reader.cancel().catch(() => undefined);
  if (!finished) throw new Error('incomplete_reply'); // connection dropped mid-reply
  const reply = cleanReply(raw);
  if (!reply) throw new Error('empty_reply');
  return reply;
}

function aiFailure(e: unknown, companion: string): Response {
  const reason = e instanceof Error ? e.message : '';
  if (reason === 'not_configured') {
    return fail(503, 'ai_not_configured', 'The AI companion has not been set up on the server yet.');
  }
  if (reason === 'provider_rate_limited') {
    return fail(503, 'ai_unavailable', `${companion} is very busy right now. Please try again in a little while.`);
  }
  return fail(502, 'ai_unavailable', `${companion} couldn't reply just now. Please try again.`);
}

// deno-lint-ignore no-explicit-any
type Admin = ReturnType<typeof createClient<any>>;
type Profile = Record<string, unknown> & ProfileContext & { name?: string; companion_name?: string; companion_style?: string };

/** The person's profile, with fallbacks for databases that have not had the latest updates yet. */
async function loadProfile(admin: Admin, id: string): Promise<Profile | null> {
  const BASIC = 'name, age, companion_name, companion_style';
  const P9 = `${BASIC}, profession, occupation_details, goals, interests, country, preferred_language, memory_enabled`;
  const P12 = `${P9}, humor_style`;
  for (const cols of [`${P12}, script_pref, slang_level, mild_swearing, roasting`, P12, P9, BASIC]) {
    const { data, error } = await admin.from('profiles').select(cols).eq('id', id).maybeSingle();
    if (!error) return data as Profile | null;
  }
  return null;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return fail(405, 'invalid_input', 'Use POST.');

  const url = Deno.env.get('SUPABASE_URL');
  const key = serviceKey();
  if (!url || !key) return fail(500, 'server_error', 'The server is not set up correctly.');
  const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  try {
    // 1. Who is calling? Verify the user's session token with Supabase Auth.
    const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
    const { data: userData, error: userError } = token
      ? await admin.auth.getUser(token)
      : { data: { user: null }, error: new Error('missing token') };
    const user = userData?.user;
    if (userError || !user) return fail(401, 'unauthorized', 'Please log in again.');

    // 2. Validate input.
    let body: { message?: unknown; conversationId?: unknown; stream?: unknown; checkIn?: unknown };
    try {
      body = await req.json();
    } catch {
      return fail(400, 'invalid_input', 'Invalid request.');
    }
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    if (!message) return fail(400, 'invalid_input', 'Please type a message.');
    if (message.length > MAX_MESSAGE_LENGTH) {
      return fail(400, 'invalid_input', `Messages can be up to ${MAX_MESSAGE_LENGTH} characters.`);
    }
    const wantStream = body.stream === true;
    const requestedId = body.conversationId;
    if (requestedId != null && (typeof requestedId !== 'string' || !UUID.test(requestedId))) {
      return fail(400, 'invalid_input', 'Invalid conversation.');
    }

    // 3. Rate limit: count this user's recent messages.
    const countSince = async (ms: number) => {
      const { count, error } = await admin
        .from('messages')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('role', 'user')
        .gte('created_at', new Date(Date.now() - ms).toISOString());
      if (error) throw error;
      return count ?? 0;
    };
    // Everything below only reads, so it all runs at once instead of one lookup after another.
    const lastMinute = countSince(60_000);
    const lastDay = countSince(86_400_000);
    const profileLoad = loadProfile(admin, user.id);
    const since = new Date(Date.now() - 18 * 3600 * 1000).toISOString();
    const checkInLoad = admin
      .from('mood_entries')
      .select('mood_score, energy, sleep_quality, stress')
      .eq('user_id', user.id)
      .gte('updated_at', since)
      .order('entry_date', { ascending: false })
      .limit(1)
      .maybeSingle();
    const memoriesLoad = admin
      .from('memories')
      .select('kind, content')
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false })
      .limit(100);
    const convoLoad = requestedId
      ? Promise.all([
          admin.from('conversations').select('id').eq('id', requestedId as string).eq('user_id', user.id).maybeSingle(),
          admin
            .from('messages')
            .select('role, content')
            .eq('conversation_id', requestedId as string)
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            .limit(CONTEXT_MESSAGES),
        ])
      : null;
    // Nothing else may fail unhandled if the rate limit stops us early.
    for (const p of [profileLoad, checkInLoad, memoriesLoad, convoLoad]) Promise.resolve(p).catch(() => undefined);

    if ((await lastMinute) >= RATE_LIMIT_PER_MINUTE) {
      return fail(429, 'rate_limited', "You're sending messages quickly. Please wait a moment and try again.");
    }
    if ((await lastDay) >= RATE_LIMIT_PER_DAY) {
      return fail(429, 'rate_limited', "You've reached today's message limit. Please come back tomorrow.");
    }

    // 4. The conversation (checking ownership) and its recent context.
    let conversationId = requestedId as string | null;
    let history: { role: string; content: string }[] = [];
    if (convoLoad) {
      const [{ data: convo, error }, { data: recent, error: msgError }] = await convoLoad;
      if (error) throw error;
      if (!convo) return fail(404, 'not_found', 'That conversation no longer exists.');
      if (msgError) throw msgError;
      history = (recent ?? []).reverse();
    }

    // 5. Who the companion is for this person: their chosen name and style, plus the background
    //    they chose to share and today's check-in.
    const profile = await profileLoad;
    const { data: checkIn } = await checkInLoad;
    const firstName = clip(String(profile?.name ?? 'there').split(' ')[0], 50) || 'there';
    const companion = safeCompanionName(profile?.companion_name);
    // Small things remembered from earlier chats (Phase 9), unless the person switched memory off.
    const memoryOn = (profile as { memory_enabled?: boolean } | null)?.memory_enabled === true;
    const known: Memory[] = memoryOn ? (((await memoriesLoad).data ?? []) as Memory[]) : [];
    const context =
      personContext(firstName, profile as ProfileContext | null, checkIn as TodayCheckIn | null) +
      memoryContext(firstName, known);
    const aiMessages: ChatTurn[] = [
      {
        role: 'system',
        content: systemPrompt(
          companion,
          safeStyle(profile?.companion_style),
          firstName,
          context,
          safeHumor((profile as { humor_style?: string } | null)?.humor_style),
          {
            personality: personalityStable(safeTone(profile as Parameters<typeof safeTone>[0])),
            turn: personalityTurn(message, safeTone(profile as Parameters<typeof safeTone>[0]), history),
            checkIn: safeCheckIn(body.checkIn),
          },
        ),
      },
      ...recentContext(history),
      { role: 'user', content: message },
    ];
    const prefersIndic = INDIC_SCRIPT.test(message) || (profile as { script_pref?: string } | null)?.script_pref === 'telugu';
    const maxTokens = prefersIndic ? MAX_REPLY_TOKENS_INDIC : MAX_REPLY_TOKENS;

    // 6. Crisis-aware handling: a fixed, safe reply instead of an AI-generated one.
    const crisisHindi = CRISIS_PATTERN_HI.test(message);
    const crisis = crisisHindi || CRISIS_PATTERN.test(message);
    const crisisReply = crisisHindi ? `${CRISIS_REPLY_HI}\n\n${CRISIS_REPLY}` : CRISIS_REPLY;

    // Look for small things worth remembering, alongside the reply. Never for crisis or
    // sensitive messages. Nothing is saved unless the conversation itself is saved.
    const noticed: Promise<Memory[]> =
      memoryOn && !crisis && worthChecking(message)
        ? callAI(extractionMessages(message, known), { maxTokens: 300, temperature: 0, timeoutMs: 15_000, background: true })
            .then((raw) => parseMemories(raw, known))
            .catch(() => [])
        : Promise.resolve([]);
    const rememberAfterSave = async (): Promise<string[]> => {
      const task = noticed.then(async (items) => {
        const saved: string[] = [];
        for (const m of items) {
          const { error } = await admin.from('memories').insert({ user_id: user.id, kind: m.kind, content: m.content, source: 'chat' });
          if (!error) saved.push(m.content); // duplicates and the 100-item limit are simply skipped
        }
        return saved;
      });
      // Finish in the background if it takes longer than the reply (Supabase keeps the worker alive).
      (globalThis as { EdgeRuntime?: { waitUntil: (p: Promise<unknown>) => void } }).EdgeRuntime?.waitUntil(task);
      return (await Promise.race([task, new Promise<null>((r) => setTimeout(() => r(null), 2500))])) ?? [];
    };

    // Saves both messages once the full reply exists. A new conversation is only created then.
    const saveExchange = async (reply: string) => {
      let id = conversationId;
      if (!id) {
        const title = message.replace(/\s+/g, ' ').slice(0, 40) + (message.length > 40 ? '…' : '');
        const { data: convo, error } = await admin
          .from('conversations')
          .insert({ user_id: user.id, title })
          .select('id')
          .single();
        if (error) throw error;
        id = convo.id as string;
      } else {
        await admin.from('conversations').update({ updated_at: new Date().toISOString() }).eq('id', id);
      }

      const now = Date.now();
      const { data: saved, error: saveError } = await admin
        .from('messages')
        .insert([
          { conversation_id: id, user_id: user.id, role: 'user', content: message, created_at: new Date(now).toISOString() },
          { conversation_id: id, user_id: user.id, role: 'assistant', content: reply, created_at: new Date(now + 1).toISOString() },
        ])
        .select('id, role, content, created_at');
      if (saveError) throw saveError;

      const userMsg = saved!.find((m) => m.role === 'user')!;
      const aiMsg = saved!.find((m) => m.role === 'assistant')!;
      return {
        conversationId: id,
        crisis,
        userMessage: { id: userMsg.id, content: userMsg.content, createdAt: userMsg.created_at },
        reply: { id: aiMsg.id, content: aiMsg.content, createdAt: aiMsg.created_at },
      };
    };

    if (!wantStream) {
      let reply: string;
      if (crisis) {
        reply = crisisReply;
      } else {
        try {
          reply = await callAI(aiMessages, { maxTokens });
        } catch (e) {
          return aiFailure(e, companion);
        }
      }
      const saved = await saveExchange(reply);
      return json(200, { ...saved, remembered: await rememberAfterSave() });
    }

    // 7. Streamed reply. Wait until the provider accepts the request, so setup problems
    //    (no key, provider down, rate limits) still come back as normal error responses.
    let ai: { res: Response; finish: () => void } | null = null;
    if (!crisis) {
      try {
        ai = await startAI(aiMessages, true, { maxTokens });
      } catch (e) {
        return aiFailure(e, companion);
      }
    }

    const encoder = new TextEncoder();
    const events = new ReadableStream<Uint8Array>({
      async start(controller) {
        let open = true;
        const send = (event: Record<string, unknown>) => {
          if (!open) return;
          try {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
          } catch {
            open = false; // the app went away; the reply is still saved below
          }
        };
        let reply: string | null = null;
        try {
          if (crisis) {
            reply = crisisReply;
            send({ type: 'delta', text: reply });
          } else {
            reply = await readAIStream(ai!.res, (text) => send({ type: 'delta', text }));
          }
          const saved = await saveExchange(reply);
          send({ type: 'done', ...saved, remembered: await rememberAfterSave() });
        } catch (e) {
          console.error('companion-chat stream failed:', e instanceof Error ? e.message : 'unknown error');
          send(
            reply === null
              ? { type: 'error', error: 'ai_unavailable', message: `${companion} couldn't finish replying. Please try again.` }
              : { type: 'error', error: 'server_error', message: 'Something went wrong on our side. Please try again.' },
          );
        } finally {
          ai?.finish();
          open = false;
          try {
            controller.close();
          } catch {
            /* already closed */
          }
        }
      },
    });
    return new Response(events, {
      headers: {
        ...CORS,
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache',
        'X-Accel-Buffering': 'no',
      },
    });
  } catch (e) {
    console.error('companion-chat failed:', e instanceof Error ? e.message : 'unknown error');
    return fail(500, 'server_error', 'Something went wrong on our side. Please try again.');
  }
});
