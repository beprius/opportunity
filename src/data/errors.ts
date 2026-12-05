/** Normalised error of the data layer. `code` is a stable identifier used for translated messages. */
export class DataError extends Error {
  constructor(public code: string, message: string, public override cause?: unknown) {
    super(message);
  }
}

const KNOWN = ['invalid_link', 'invalid_payload', 'rate_limited', 'not_found', 'forbidden', 'scientific_key_requires_confirmation'];

export function toDataError(e: unknown): DataError {
  if (e instanceof DataError) return e;
  const err = e as { message?: string; code?: string; details?: string; hint?: string; status?: number } | null;
  const msg = err?.message ?? String(e);
  const known = KNOWN.find((k) => msg.includes(k));
  if (known) return new DataError(known, err?.details ? `${msg}: ${err.details}` : msg, e);
  if (err?.code === '42501' || /permission denied|row-level security/i.test(msg)) return new DataError('forbidden', msg, e);
  if (/Failed to fetch|NetworkError|network/i.test(msg)) return new DataError('network', msg, e);
  if (/Invalid login credentials/i.test(msg)) return new DataError('invalid_credentials', msg, e);
  if (/Email not confirmed/i.test(msg)) return new DataError('email_not_confirmed', msg, e);
  if (/already registered|already been registered/i.test(msg)) return new DataError('email_taken', msg, e);
  if (/weak|password should/i.test(msg)) return new DataError('weak_password', msg, e);
  if (/banned/i.test(msg)) return new DataError('account_disabled', msg, e);
  if (/At least one active supervisor/i.test(msg)) return new DataError('last_supervisor', msg, e);
  if (/scientific configuration/i.test(msg)) return new DataError('science_config_locked', msg, e);
  return new DataError('unknown', msg, e);
}

/** Unwraps a Supabase `{ data, error }` result. */
export function unwrap<D>(res: { data: D; error: unknown }): NonNullable<D> {
  if (res.error) throw toDataError(res.error);
  return res.data as NonNullable<D>;
}
