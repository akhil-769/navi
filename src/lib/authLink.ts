import { Platform } from 'react-native';

import { config } from '@/constants/config';

/**
 * Links in Supabase's emails (confirm your email, reset your password) come back to NaVi's website with
 * the result after the # in the address. This reads it once and removes it from the address bar, so a
 * login can't be left behind in the browser's history or copied by accident.
 */
export type AuthLink =
  | { kind: 'session'; accessToken: string; refreshToken: string; recovery: boolean }
  | { kind: 'error'; message: string };

export function parseAuthLink(hash: string): AuthLink | null {
  const p = new URLSearchParams(hash.replace(/^#/, ''));
  const accessToken = p.get('access_token');
  const refreshToken = p.get('refresh_token');
  if (accessToken && refreshToken) {
    return { kind: 'session', accessToken, refreshToken, recovery: p.get('type') === 'recovery' };
  }
  if (!p.get('error') && !p.get('error_code')) return null;
  return {
    kind: 'error',
    // Mail services often open links themselves to check them, which uses the link up.
    message:
      p.get('error_code') === 'otp_expired' || p.get('error') === 'access_denied'
        ? 'That email link was already used or has expired. Your email may already be confirmed, so try logging in. You can also ask for a new link there.'
        : "That email link didn't work. Try logging in, or ask for a new link there.",
  };
}

let pending: AuthLink | null = null;
if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location.hash) {
  pending = parseAuthLink(window.location.hash);
  if (pending) window.history.replaceState(null, '', window.location.pathname + window.location.search);
}

/** The link this page was opened with, the first time it is asked for. */
export function takeAuthLink(): AuthLink | null {
  const link = pending;
  pending = null;
  return link;
}

/** Where email links should bring people back to. Phones use the website too. */
export function emailReturnUrl(): string {
  if (Platform.OS !== 'web') return config.websiteUrl;
  return `${window.location.origin}${process.env.EXPO_BASE_URL ?? ''}/`;
}

/** The inbox to offer as a button, for the common free email services. */
export function inboxFor(email: string): { name: string; url: string } | null {
  const domain = email.trim().toLowerCase().split('@')[1] ?? '';
  if (/^(gmail|googlemail)\.com$/.test(domain)) return { name: 'Gmail', url: 'https://mail.google.com/mail/' };
  if (/^(outlook|hotmail|live|msn)\./.test(domain)) return { name: 'Outlook', url: 'https://outlook.live.com/mail/' };
  if (/^(yahoo|ymail)\./.test(domain)) return { name: 'Yahoo Mail', url: 'https://mail.yahoo.com/' };
  return null;
}
