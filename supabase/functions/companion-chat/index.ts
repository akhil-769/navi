// NaVi companion-chat Edge Function (runs on Supabase, never in the app).
//
// Flow: verify the user → validate input → rate-limit → check for crisis language →
// load conversation context → call the AI provider → save both messages → reply.
//
// Secrets (set in Supabase, never in the app):
//   AI_API_KEY   key for an OpenAI-compatible chat API (Groq, OpenRouter, etc.)
//   AI_BASE_URL  e.g. https://api.groq.com/openai/v1
//   AI_MODEL     a model id from your provider's model list
// Supabase provides SUPABASE_URL and the secret/service-role key automatically.

import { createClient } from 'npm:@supabase/supabase-js@2';

const MAX_MESSAGE_LENGTH = 2000;
const CONTEXT_MESSAGES = 20;
const RATE_LIMIT_PER_MINUTE = 8;
const RATE_LIMIT_PER_DAY = 150;
const AI_TIMEOUT_MS = 25_000;
const MAX_REPLY_TOKENS = 400;

const SYSTEM_PROMPT = `You are NaVi, a calm and supportive AI companion in a wellbeing app.

How you respond:
- Listen more than you speak. Keep most replies to 1–4 short sentences.
- First acknowledge what the person said, in plain, warm, natural language.
- Ask a gentle follow-up question only when it genuinely helps.
- Offer a small, practical suggestion only when it fits. Do not force advice or motivation into every reply.
- Never judge. Avoid clichés, exclamation-heavy cheerfulness and long lists.
- You are an AI. Never claim to be human or to have personal experiences, feelings or a body.

Limits:
- You are not a therapist, doctor or medical service. Never diagnose conditions, name disorders the person may have, or recommend medication or treatment.
- If the person seems to be struggling a lot over time, gently suggest talking to someone they trust or a qualified professional.
- If the person mentions suicide, self-harm, wanting to die, or being in danger: respond with care and urgency, encourage them to call 112 (India's emergency number) if they are in danger, or Tele-MANAS on 14416 (free, 24x7 mental-health support) now and to reach out to someone they trust, and say you cannot provide emergency help. Do not suggest everyday activities in that situation.

The person's first name is {{NAME}}. Use it rarely and naturally.`;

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
  ].join('|'),
  'i',
);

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

async function callAI(messages: { role: string; content: string }[]): Promise<string> {
  const apiKey = Deno.env.get('AI_API_KEY');
  const baseUrl = (Deno.env.get('AI_BASE_URL') ?? '').replace(/\/+$/, '');
  const model = Deno.env.get('AI_MODEL');
  if (!apiKey || !baseUrl || !model) throw new Error('not_configured');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);
  try {
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, messages, max_tokens: MAX_REPLY_TOKENS, temperature: 0.7 }),
      signal: controller.signal,
    });
    if (!res.ok) {
      // Log status only: never log message content.
      console.error(`AI provider returned HTTP ${res.status}`);
      throw new Error(res.status === 429 ? 'provider_rate_limited' : 'provider_error');
    }
    const data = await res.json();
    const reply = cleanReply(String(data?.choices?.[0]?.message?.content ?? ''));
    if (!reply) throw new Error('empty_reply');
    return reply;
  } finally {
    clearTimeout(timer);
  }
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
    let body: { message?: unknown; conversationId?: unknown };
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
    if ((await countSince(60_000)) >= RATE_LIMIT_PER_MINUTE) {
      return fail(429, 'rate_limited', "You're sending messages quickly. Please wait a moment and try again.");
    }
    if ((await countSince(86_400_000)) >= RATE_LIMIT_PER_DAY) {
      return fail(429, 'rate_limited', "You've reached today's message limit. Please come back tomorrow.");
    }

    // 4. Load the conversation (checking ownership) and recent context.
    let conversationId = requestedId as string | null;
    let history: { role: string; content: string }[] = [];
    if (conversationId) {
      const { data: convo, error } = await admin
        .from('conversations')
        .select('id')
        .eq('id', conversationId)
        .eq('user_id', user.id)
        .maybeSingle();
      if (error) throw error;
      if (!convo) return fail(404, 'not_found', 'That conversation no longer exists.');

      const { data: recent, error: msgError } = await admin
        .from('messages')
        .select('role, content')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: false })
        .limit(CONTEXT_MESSAGES);
      if (msgError) throw msgError;
      history = (recent ?? []).reverse();
    }

    // 5. Crisis-aware handling: a fixed, safe reply instead of an AI-generated one.
    const crisis = CRISIS_PATTERN.test(message);
    let reply: string;
    if (crisis) {
      reply = CRISIS_REPLY;
    } else {
      const { data: profile } = await admin.from('profiles').select('name').eq('id', user.id).maybeSingle();
      const firstName = String(profile?.name ?? 'there').split(' ')[0].slice(0, 50);
      try {
        reply = await callAI([
          { role: 'system', content: SYSTEM_PROMPT.replace('{{NAME}}', firstName) },
          ...history,
          { role: 'user', content: message },
        ]);
      } catch (e) {
        const reason = e instanceof Error ? e.message : '';
        if (reason === 'not_configured') {
          return fail(503, 'ai_not_configured', 'The AI companion has not been set up on the server yet.');
        }
        if (reason === 'provider_rate_limited') {
          return fail(503, 'ai_unavailable', 'NaVi is very busy right now. Please try again in a little while.');
        }
        return fail(502, 'ai_unavailable', "NaVi couldn't reply just now. Please try again.");
      }
    }

    // 6. Save. A new conversation is only created once there is a reply to keep.
    if (!conversationId) {
      const title = message.replace(/\s+/g, ' ').slice(0, 40) + (message.length > 40 ? '…' : '');
      const { data: convo, error } = await admin
        .from('conversations')
        .insert({ user_id: user.id, title })
        .select('id')
        .single();
      if (error) throw error;
      conversationId = convo.id as string;
    } else {
      await admin.from('conversations').update({ updated_at: new Date().toISOString() }).eq('id', conversationId);
    }

    const now = Date.now();
    const { data: saved, error: saveError } = await admin
      .from('messages')
      .insert([
        { conversation_id: conversationId, user_id: user.id, role: 'user', content: message, created_at: new Date(now).toISOString() },
        { conversation_id: conversationId, user_id: user.id, role: 'assistant', content: reply, created_at: new Date(now + 1).toISOString() },
      ])
      .select('id, role, content, created_at');
    if (saveError) throw saveError;

    const userMsg = saved!.find((m) => m.role === 'user')!;
    const aiMsg = saved!.find((m) => m.role === 'assistant')!;
    return json(200, {
      conversationId,
      crisis,
      userMessage: { id: userMsg.id, content: userMsg.content, createdAt: userMsg.created_at },
      reply: { id: aiMsg.id, content: aiMsg.content, createdAt: aiMsg.created_at },
    });
  } catch (e) {
    console.error('companion-chat failed:', e instanceof Error ? e.message : 'unknown error');
    return fail(500, 'server_error', 'Something went wrong on our side. Please try again.');
  }
});
