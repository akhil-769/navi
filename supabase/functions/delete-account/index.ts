// NaVi delete-account Edge Function.
// Permanently deletes the signed-in user. Every table references auth.users with
// ON DELETE CASCADE, so their profile, mood entries, activities, conversations, messages
// and reminder settings are removed by the database in the same operation.
// Needs the secret/service-role key, which is why this runs on the server.

import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
}

function serviceKey(): string | undefined {
  const keys = Deno.env.get('SUPABASE_SECRET_KEYS');
  if (keys) {
    try {
      const parsed = JSON.parse(keys) as Record<string, string>;
      if (parsed.default) return parsed.default;
    } catch {
      /* fall back to the legacy variable */
    }
  }
  return Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json(405, { error: 'invalid_input', message: 'Use POST.' });

  const url = Deno.env.get('SUPABASE_URL');
  const key = serviceKey();
  if (!url || !key) return json(500, { error: 'server_error', message: 'The server is not set up correctly.' });
  const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  // Only the signed-in user can delete their own account: the id comes from their verified token,
  // never from the request body.
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!token) return json(401, { error: 'unauthorized', message: 'Please log in again.' });
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data?.user) return json(401, { error: 'unauthorized', message: 'Please log in again.' });

  const { error: deleteError } = await admin.auth.admin.deleteUser(data.user.id);
  if (deleteError) {
    console.error('delete-account failed:', deleteError.message);
    return json(500, { error: 'server_error', message: 'Your account could not be deleted. Please try again.' });
  }
  return json(200, { deleted: true });
});
