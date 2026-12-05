import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, ErrorMessage, Input } from '@/components/ui';
import { authRepository } from '@/data/authRepository';

/** TOTP enrolment: shows the QR code / secret, then verifies the first code. */
export function MfaEnroll({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation();
  const [factor, setFactor] = useState<{ factorId: string; qrCode: string; secret: string } | null>(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  if (!factor) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-slate-700">{t('app.mfa.enrollIntro')}</p>
        <ErrorMessage error={error} />
        <Button loading={busy} onClick={async () => {
          setBusy(true); setError(null);
          try {
            // Remove abandoned, unverified factors before creating a new one.
            const st = await authRepository.mfaStatus();
            for (const f of st.totp.filter((x) => x.status !== 'verified')) await authRepository.mfaUnenroll(f.id);
            setFactor(await authRepository.mfaEnroll());
          } catch (e) { setError(e); } finally { setBusy(false); }
        }}>{t('app.mfa.enrollStart')}</Button>
      </div>
    );
  }
  return (
    <form className="space-y-4" onSubmit={async (e) => {
      e.preventDefault();
      setBusy(true); setError(null);
      try { await authRepository.mfaVerify(factor.factorId, code); onDone(); } catch (err) { setError(err); } finally { setBusy(false); }
    }}>
      <p className="text-sm text-slate-700">{t('app.mfa.scan')}</p>
      <img src={factor.qrCode} alt={t('app.mfa.qrAlt')} className="mx-auto size-48 rounded-lg border border-slate-200 bg-white p-2" />
      <details className="text-sm">
        <summary className="cursor-pointer text-brand-700">{t('app.mfa.manualEntry')}</summary>
        <code className="mt-2 block break-all rounded bg-slate-100 p-2 font-mono text-xs">{factor.secret}</code>
      </details>
      <Input label={t('app.mfa.code')} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required
        value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
      <ErrorMessage error={error} />
      <Button type="submit" loading={busy}>{t('app.mfa.activate')}</Button>
    </form>
  );
}
