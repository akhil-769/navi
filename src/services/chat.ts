import { FunctionsFetchError, FunctionsHttpError } from '@supabase/supabase-js';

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

/**
 * Sends a message through the secure `companion-chat` Edge Function.
 * The AI key lives only on the server; the app never talks to the AI provider directly.
 */
export async function sendMessage(message: string, conversationId: string | null): Promise<SendResult> {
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
  };
  return {
    conversationId: d.conversationId,
    crisis: d.crisis,
    userMessage: { ...d.userMessage, role: 'user' },
    reply: { ...d.reply, role: 'assistant' },
  };
}
