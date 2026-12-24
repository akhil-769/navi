import { FunctionsFetchError, FunctionsHttpError } from '@supabase/supabase-js';
import { fetch as streamingFetch } from 'expo/fetch';

import { config } from '@/constants/config';
import { friendlyError } from '@/lib/errors';
import { requireSupabase } from '@/lib/supabase';
import type { ChatMessage, Conversation } from '@/types';

/** A chat error with a code the screen can react to, and a message safe to show. */
export class ChatError extends Error {
  constructor(
    public code:
      | 'unauthorized'
      | 'invalid_input'
      | 'not_found'
      | 'rate_limited'
      | 'ai_not_configured'
      | 'ai_unavailable'
      | 'offline'
      | 'server_error',
    message: string,
  ) {
    super(message);
  }
}

export interface SendResult {
  conversationId: string;
  crisis: boolean;
  userMessage: ChatMessage;
  reply: ChatMessage;
  /** Small things the companion will now remember (shown under the reply). */
  remembered: string[];
}

export async function listConversations(limit = 30): Promise<Conversation[]> {
  const { data, error } = await requireSupabase()
    .from('conversations')
    .select('id, title, updated_at')
    .order('updated_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []).map((c) => ({ id: c.id, title: c.title, updatedAt: c.updated_at }));
}

export async function fetchMessages(conversationId: string, limit = 200): Promise<ChatMessage[]> {
  const { data, error } = await requireSupabase()
    .from('messages')
    .select('id, role, content, created_at')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true })
    .limit(limit);
  if (error) throw error;
  return (data ?? []).map((m) => ({
    id: m.id,
    role: m.role as ChatMessage['role'],
    content: m.content,
    createdAt: m.created_at,
  }));
}

export async function deleteConversation(conversationId: string): Promise<void> {
  const { error } = await requireSupabase().from('conversations').delete().eq('id', conversationId);
  if (error) throw error;
}

/** Messages on their way: the server saves them only once the reply is complete. */
const sending = new Set<Promise<unknown>>();
function track<T>(work: Promise<T>): Promise<T> {
  sending.add(work);
  const done = () => void sending.delete(work);
  work.then(done, done);
  return work;
}

/** When this login began, from the login token itself, so it is the same after the app restarts. */
async function sessionStart(): Promise<string> {
  const { data } = await requireSupabase().auth.getSession();
  const session = data.session;
  if (!session) throw new Error('no session');
  try {
    const part = session.access_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const claims = JSON.parse(atob(part)) as { amr?: { timestamp?: number }[] };
    const times = (claims.amr ?? []).map((a) => a.timestamp).filter((t): t is number => typeof t === 'number');
    if (times.length) return new Date(Math.min(...times) * 1000).toISOString();
  } catch {
    /* fall back to the time stored with the user */
  }
  if (!session.user.last_sign_in_at) throw new Error('unknown session start');
  return session.user.last_sign_in_at;
}

/**
 * Permanently deletes everything said since this login. Conversations begun earlier keep their
 * earlier messages. Used when logging out; throws if the deletion could not be confirmed.
 */
export async function deleteSessionChats(timeoutMs = 15_000): Promise<void> {
  const work = async () => {
    const start = await sessionStart();
    // A reply still being written would otherwise be saved after the deletion.
    await Promise.allSettled([...sending]);
    const db = requireSupabase();
    const messages = await db.from('messages').delete().gte('created_at', start);
    if (messages.error) throw messages.error;
    const conversations = await db.from('conversations').delete().gte('created_at', start);
    if (conversations.error) throw conversations.error;
  };
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('timed out')), timeoutMs);
  });
  try {
    await Promise.race([work(), limit]);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Sends a message through the secure `companion-chat` Edge Function.
 * The AI key lives only on the server; the app never talks to the AI provider directly.
 */
export function sendMessage(message: string, conversationId: string | null): Promise<SendResult> {
  return track(sendWhole(message, conversationId));
}

async function sendWhole(message: string, conversationId: string | null): Promise<SendResult> {
  const { data, error } = await requireSupabase().functions.invoke('companion-chat', {
    body: { message, conversationId },
  });

  if (error) {
    if (error instanceof FunctionsHttpError) {
      let body: { error?: string; message?: string } = {};
      try {
        body = await error.context.json();
      } catch {
        /* non-JSON error body */
      }
      const code = (body.error ?? 'server_error') as ChatError['code'];
      throw new ChatError(code, body.message ?? "NaVi couldn't reply just now. Please try again.");
    }
    if (error instanceof FunctionsFetchError) {
      throw new ChatError('offline', "You seem to be offline. Your message wasn't sent.");
    }
    throw new ChatError('server_error', friendlyError(error, "NaVi couldn't reply just now. Please try again."));
  }

  const d = data as {
    conversationId: string;
    crisis: boolean;
    userMessage: { id: string; content: string; createdAt: string };
    reply: { id: string; content: string; createdAt: string };
    remembered?: unknown;
  };
  return toResult(d);
}

type ServerResult = {
  conversationId: string;
  crisis: boolean;
  userMessage: { id: string; content: string; createdAt: string };
  reply: { id: string; content: string; createdAt: string };
  remembered?: unknown;
};

function toResult(d: ServerResult): SendResult {
  return {
    conversationId: d.conversationId,
    crisis: d.crisis,
    userMessage: { ...d.userMessage, role: 'user' },
    reply: { ...d.reply, role: 'assistant' },
    remembered: Array.isArray(d.remembered) ? d.remembered.filter((x): x is string => typeof x === 'string') : [],
  };
}

const NO_REPLY = "Couldn't get a reply just now. Please try again.";

/**
 * Like sendMessage, but the reply streams in: onText is called with each new piece of text as
 * the AI writes it. Resolves with the saved messages once the server has stored them.
 * Uses Expo's fetch, which can read a response while it is still arriving.
 */
/** A mood the person chose in a check-in; shapes this conversation only (Phase 14). */
export interface ChatCheckIn {
  mood: 'good' | 'okay' | 'low' | 'stressed' | 'tired';
  note?: string;
}

export function streamMessage(...args: Parameters<typeof streamReply>): Promise<SendResult> {
  return track(streamReply(...args));
}

async function streamReply(
  message: string,
  conversationId: string | null,
  onText: (text: string) => void,
  checkIn?: ChatCheckIn | null,
): Promise<SendResult> {
  const client = requireSupabase();
  const { data: sessionData } = await client.auth.getSession(); // refreshes an expired token
  const token = sessionData.session?.access_token;
  if (!token) throw new ChatError('unauthorized', 'Please log in again.');

  let res: Awaited<ReturnType<typeof streamingFetch>>;
  try {
    res = await streamingFetch(`${config.supabaseUrl.replace(/\/+$/, '')}/functions/v1/companion-chat`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        apikey: config.supabasePublishableKey,
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
      },
      body: JSON.stringify({ message, conversationId, stream: true, ...(checkIn ? { checkIn } : {}) }),
    });
  } catch {
    throw new ChatError('offline', "You seem to be offline. Your message wasn't sent.");
  }

  if (!res.ok) {
    let body: { error?: string; message?: string } = {};
    try {
      body = await res.json();
    } catch {
      /* non-JSON error body */
    }
    throw new ChatError((body.error ?? 'server_error') as ChatError['code'], body.message ?? NO_REPLY);
  }

  // A server without streaming support answers with the whole reply at once.
  if (!(res.headers.get('content-type') ?? '').includes('text/event-stream') || !res.body) {
    return toResult((await res.json()) as ServerResult);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let end: number;
      while ((end = buffer.indexOf('\n\n')) >= 0) {
        const block = buffer.slice(0, end);
        buffer = buffer.slice(end + 2);
        const data = block
          .split('\n')
          .filter((l) => l.startsWith('data:'))
          .map((l) => l.slice(5).trim())
          .join('');
        if (!data) continue;
        const event = JSON.parse(data) as
          | { type: 'delta'; text: string }
          | ({ type: 'done' } & ServerResult)
          | { type: 'error'; error?: string; message?: string };
        if (event.type === 'delta') onText(event.text);
        else if (event.type === 'done') return toResult(event);
        else if (event.type === 'error') {
          throw new ChatError((event.error ?? 'server_error') as ChatError['code'], event.message ?? NO_REPLY);
        }
      }
    }
  } catch (e) {
    if (e instanceof ChatError) throw e;
    throw new ChatError('offline', 'The connection dropped before the reply finished. Please try again.');
  } finally {
    reader.cancel().catch(() => undefined);
  }
  throw new ChatError('ai_unavailable', 'The reply was cut off. Please try again.');
}

export type ReportReason = 'harmful' | 'unhelpful' | 'inaccurate' | 'other';

/** Reports an AI reply for review. RLS only allows reporting replies in the user's own conversations. */
export async function reportMessage(messageId: string, reason: ReportReason, note: string): Promise<void> {
  const { error } = await requireSupabase()
    .from('message_reports')
    .insert({ message_id: messageId, reason, note: note.trim() || null });
  if (error) {
    if (error.code === '23505') throw new Error("You've already reported this reply. Thank you.");
    throw new Error(friendlyError(error, 'Your report was not sent. Please try again.'));
  }
}
