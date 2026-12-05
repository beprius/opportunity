import type { Session } from '@supabase/supabase-js';
import { appUrl, getConfig } from '@/config/env';
import { supabase } from '@/lib/supabase';
import { toDataError, unwrap } from './errors';

export type { Session };

export interface SignUpInput {
  email: string;
  password: string;
  name: string;
  surname: string;
  organization: string;
}

export type EmailOtpType = 'signup' | 'recovery' | 'email_change' | 'email' | 'invite';

/** Authentication adapter (Supabase Auth). */
export const authRepository = {
  async getSession(): Promise<Session | null> {
    const res = await supabase().auth.getSession();
    if (res.error) throw toDataError(res.error);
    return res.data.session;
  },
  onChange(cb: (session: Session | null) => void): () => void {
    const { data } = supabase().auth.onAuthStateChange((_e, s) => cb(s));
    return () => data.subscription.unsubscribe();
  },
  async signIn(email: string, password: string) {
    const res = await supabase().auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    if (res.error) throw toDataError(res.error);
    return res.data.session;
  },
  async signUp(input: SignUpInput) {
    const res = await supabase().auth.signUp({
      email: input.email.trim().toLowerCase(),
      password: input.password,
      // Only descriptive metadata: the role is ALWAYS assigned server-side ('user').
      options: { data: { name: input.name, surname: input.surname, organization: input.organization }, emailRedirectTo: getConfig().publicSiteUrl },
    });
    if (res.error) throw toDataError(res.error);
    // Supabase returns a user without identities when the e-mail already exists (anti-enumeration).
    return { alreadyRegistered: (res.data.user?.identities ?? []).length === 0 };
  },
  async signOut() {
    await supabase().auth.signOut();
  },
  async verifyEmailLink(tokenHash: string, type: EmailOtpType) {
    const res = await supabase().auth.verifyOtp({ token_hash: tokenHash, type });
    if (res.error) throw toDataError(res.error);
    return res.data.session;
  },
  async resendConfirmation(email: string) {
    const res = await supabase().auth.resend({ type: 'signup', email: email.trim().toLowerCase(), options: { emailRedirectTo: getConfig().publicSiteUrl } });
    if (res.error) throw toDataError(res.error);
  },
  async requestPasswordReset(email: string) {
    const res = await supabase().auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: appUrl('/auth/reset-password') });
    if (res.error) throw toDataError(res.error);
  },
  /** Re-authenticates with the current password before sensitive changes (original behaviour). */
  async verifyPassword(email: string, password: string) {
    const res = await supabase().auth.signInWithPassword({ email, password });
    if (res.error) throw toDataError(res.error);
  },
  async updatePassword(password: string) {
    const res = await supabase().auth.updateUser({ password });
    if (res.error) throw toDataError(res.error);
  },
  async updateEmail(email: string) {
    const res = await supabase().auth.updateUser({ email: email.trim().toLowerCase() }, { emailRedirectTo: getConfig().publicSiteUrl });
    if (res.error) throw toDataError(res.error);
  },

  // ---- MFA (TOTP) ----
  async mfaStatus() {
    const aal = unwrap(await supabase().auth.mfa.getAuthenticatorAssuranceLevel());
    const factors = unwrap(await supabase().auth.mfa.listFactors());
    return { currentLevel: aal.currentLevel, nextLevel: aal.nextLevel, totp: factors.totp };
  },
  async mfaEnroll() {
    const res = await supabase().auth.mfa.enroll({ factorType: 'totp', friendlyName: `OPPORTUNITY ${new Date().toISOString().slice(0, 10)}` });
    if (res.error) throw toDataError(res.error);
    return { factorId: res.data.id, qrCode: res.data.totp.qr_code, secret: res.data.totp.secret };
  },
  async mfaVerify(factorId: string, code: string) {
    const res = await supabase().auth.mfa.challengeAndVerify({ factorId, code: code.trim() });
    if (res.error) throw toDataError(res.error);
    await supabase().auth.refreshSession();
  },
  async mfaUnenroll(factorId: string) {
    const res = await supabase().auth.mfa.unenroll({ factorId });
    if (res.error) throw toDataError(res.error);
  },
};
