/**
 * Turns technical errors (network, Supabase, Postgres) into short, friendly messages.
 * Never pretend an operation succeeded: callers show these messages instead.
 */
export function friendlyError(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  const raw =
    error instanceof Error
      ? error.message
      : typeof error === 'object' && error && 'message' in error
        ? String((error as { message: unknown }).message)
        : '';
  const code =
    typeof error === 'object' && error && 'code' in error ? String((error as { code: unknown }).code) : '';
  const msg = raw.toLowerCase();

  if (msg.includes('network request failed') || msg.includes('failed to fetch') || msg.includes('fetch failed')) {
    return "You seem to be offline. Check your internet connection and try again.";
  }
  if (msg.includes('invalid login credentials')) return 'That email and password do not match. Please try again.';
  if (msg.includes('email not confirmed')) {
    return 'Please confirm your email first. Check your inbox for the link we sent.';
  }
  if (msg.includes('user already registered') || code === 'user_already_exists') {
    return 'An account with this email already exists. Try logging in instead.';
  }
  if (msg.includes('email rate limit')) {
    return 'NaVi can only send a few emails an hour, and that limit is used up. Please try again in about an hour.';
  }
  if (code === 'email_address_not_authorized') {
    return "NaVi can't send email to that address yet. Please try another one.";
  }
  if (code === 'same_password') return 'That is already your password. Choose a different one, or keep it.';
  if (msg.includes('rate limit') || code === 'over_email_send_rate_limit' || code === 'over_request_rate_limit') {
    return 'Too many attempts. Please wait a few minutes and try again.';
  }
  if (msg.includes('password should be') || code === 'weak_password') {
    return 'Please choose a stronger password (at least 8 characters).';
  }
  if (msg.includes('jwt expired') || code === 'PGRST301') {
    return 'Your session has expired. Please log in again.';
  }
  if (msg.includes('not connected to its server')) return raw;
  if (msg.includes('mood check-ins can only be recorded for today')) return raw;
  return fallback;
}
