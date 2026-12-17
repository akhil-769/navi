import { FunctionsFetchError, FunctionsHttpError } from '@supabase/supabase-js';

import { requireSupabase } from '@/lib/supabase';

/**
 * Permanently deletes the signed-in user's account and all their data on the server
 * (via the `delete-account` Edge Function). Throws a friendly error if it did not happen.
 */
export async function deleteAccountOnServer(): Promise<void> {
  const { data, error } = await requireSupabase().functions.invoke('delete-account', { body: {} });
  if (error) {
    if (error instanceof FunctionsHttpError) {
      let message = 'Your account could not be deleted. Please try again.';
      try {
        const body = await error.context.json();
        if (body?.message) message = body.message;
      } catch {
        /* keep default message */
      }
      throw new Error(message);
    }
    if (error instanceof FunctionsFetchError) {
      throw new Error("You seem to be offline. Your account has not been deleted.");
    }
    throw new Error('Your account could not be deleted. Please try again.');
  }
  if (!(data as { deleted?: boolean })?.deleted) {
    throw new Error('Your account could not be deleted. Please try again.');
  }
}
