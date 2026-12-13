const MESSAGES: Record<string, string> = {
  invalid_credentials: 'That email and password don’t match. Check both and try again.',
  email_not_confirmed: 'Confirm your email first. The link is in the message we sent when you signed up.',
  email_address_invalid: 'That email address can’t be used. Check it for typos.',
  email_address_not_authorized:
    'Email isn’t set up for this address yet. In Supabase, add your own email provider to send to anyone.',
  over_email_send_rate_limit: 'Too many emails sent recently. Wait an hour, then try again.',
  over_request_rate_limit: 'Too many attempts. Wait a few minutes, then try again.',
  same_password: 'That’s your current password. Choose a different one.',
  weak_password: 'That password is too easy to guess. Try a longer one.',
}

export const authMessage = ({ code, message }: { code?: string; message: string }): string =>
  MESSAGES[code ?? ''] ?? `That didn’t work: ${message}`

/** Expired or reused email links come back with the problem in the URL. */
export const linkProblem = (hash: string): string =>
  new URLSearchParams(hash.slice(1)).has('error_code')
    ? 'That link has expired or was already used. Sign in, or ask for a new one.'
    : ''
