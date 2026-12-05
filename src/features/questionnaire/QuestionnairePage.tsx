import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight, Send } from 'lucide-react';
import { Alert, Button, PageLoader, useErrorText } from '@/components/ui';
import { asset } from '@/components/Brand';
import { publicQuestionnaireRepository } from '@/data/publicQuestionnaireRepository';
import { DataError } from '@/data/errors';
import { contextVariantFor } from '@/core/questionnaires/variants';
import { changeLanguage, effectiveBundle, i18n, loadAllLanguages } from '@/i18n';
import { DEFAULT_LANG, LANG_CODES, LEGACY_QUESTIONNAIRE_LANGS, isLang } from '@/i18n/languages';
import { contentKeysForAllVariants, missingKeys } from '@/i18n/questionnaireKeys';
import {
  birthIso, buildPayload, initialState, isLegacyActivityId, isToken, itemVariantFor, missingItems, normaliseCode, stepsFor,
  validateIdentification, validatePersonal, type FlowState, type Personal, type StepId,
} from './flow';
import { DifficultyStep, GesStep, IdentificationStep, LanguageStep, LikertStep, PersonalStep } from './steps';

/** Resolves /q/<legacy 24-hex activity id>[/s] to the current secure link token. */
function LegacyRedirect({ legacyId, second }: { legacyId: string; second: boolean }) {
  const navigate = useNavigate();
  const q = useQuery({ queryKey: ['legacy-link', legacyId, second], queryFn: () => publicQuestionnaireRepository.resolveLegacy(legacyId.toLowerCase(), second), retry: false });
  useEffect(() => {
    if (q.data) navigate(`/q/${q.data}`, { replace: true });
  }, [q.data, navigate]);
  if (q.isLoading || q.data) return <PageLoader />;
  return <InvalidLink />;
}

function Shell({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  return (
    <div className="min-h-dvh bg-gradient-to-b from-brand-50 to-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <img src={asset('brand/logo.jpeg')} alt="" className="size-9 rounded-md object-cover" />
            <span className="font-semibold">{t('questionnaire')}</span>
          </div>
          <img src={asset('brand/EuropeanPicture.png')} alt="Erasmus+" className="h-8 w-auto" />
        </div>
      </header>
      <main id="main" className="mx-auto max-w-3xl px-3 py-5 sm:px-4 sm:py-8">{children}</main>
    </div>
  );
}

function InvalidLink() {
  const { t } = useTranslation();
  return (
    <Shell>
      <Alert tone="danger" title={t('app.questionnaire.invalidLinkTitle')}>{t('app.questionnaire.invalidLinkBody')}</Alert>
    </Shell>
  );
}

export function QuestionnaireRoute() {
  const { token = '' } = useParams();
  const second = useLocation().pathname.replace(/\/$/, '').endsWith('/s');
  if (isLegacyActivityId(token)) return <LegacyRedirect legacyId={token} second={second} />;
  if (!isToken(token)) return <InvalidLink />;
  return <QuestionnairePage token={token} />;
}

const STEP_TITLE: Record<StepId, string> = {
  language: 'language', identification: 'identification', personal: 'personal_information',
  CATCH: 'CATCH', NATGEN: 'NATGEN', GES: 'GES', difficulty: 'done',
};

function QuestionnairePage({ token }: { token: string }) {
  const { t } = useTranslation();
  const errorText = useErrorText();
  const navigate = useNavigate();
  const q = useQuery({ queryKey: ['public-q', token], queryFn: () => publicQuestionnaireRepository.load(token), retry: false, staleTime: Infinity });
  const langs = useQuery({ queryKey: ['all-langs'], queryFn: async () => { await loadAllLanguages(); return true; }, staleTime: Infinity });

  const [state, setState] = useState<FlowState>(() => initialState(isLang(i18n.language) ? i18n.language : DEFAULT_LANG));
  const [stepIndex, setStepIndex] = useState(0);
  const [showErrors, setShowErrors] = useState(false);
  const [idErrors, setIdErrors] = useState<string[]>([]);
  const [personalErrors, setPersonalErrors] = useState<(keyof Personal)[]>([]);
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState<unknown>(null);
  const topRef = useRef<HTMLHeadingElement>(null);
  const dirty = useRef(false);

  const set = (patch: Partial<FlowState>) => { dirty.current = true; setState((s) => ({ ...s, ...patch })); };

  // Languages offered: those whose instrument content is complete (original + reviewed overrides).
  const available = useMemo(() => {
    if (!q.data || !langs.data) return [DEFAULT_LANG] as string[];
    const keys = contentKeysForAllVariants(q.data.instruments, contextVariantFor(q.data.studyType));
    const order = [...LEGACY_QUESTIONNAIRE_LANGS, ...LANG_CODES.filter((l) => !LEGACY_QUESTIONNAIRE_LANGS.includes(l))];
    return order.filter((l) => missingKeys(effectiveBundle(l), keys).length === 0);
  }, [q.data, langs.data]);

  useEffect(() => {
    if (langs.data && !available.includes(state.lang)) {
      void changeLanguage(DEFAULT_LANG, false);
      setState((s) => ({ ...s, lang: DEFAULT_LANG }));
    }
  }, [available, langs.data, state.lang]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (dirty.current) { e.preventDefault(); } };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, []);

  if (q.isLoading || langs.isLoading) return <Shell><PageLoader /></Shell>;
  if (q.error) {
    if (q.error instanceof DataError && q.error.code === 'invalid_link') return <InvalidLink />;
    return <Shell><Alert tone="danger" title={t('app.errors.title')}>{errorText(q.error)}</Alert></Shell>;
  }
  const meta = q.data!;
  const steps = stepsFor(meta.instruments, state.known);
  const step = steps[Math.min(stepIndex, steps.length - 1)]!;
  const birth = birthIso(state.birth);
  const variant = birth ? itemVariantFor(birth, meta.studyType) : { age: 'adult' as const, context: contextVariantFor(meta.studyType) };

  const goTo = (i: number) => {
    setShowErrors(false);
    setStepIndex(i);
    requestAnimationFrame(() => { window.scrollTo({ top: 0 }); topRef.current?.focus(); });
  };
  const focusFirstMissing = (prefix: string, idx: number[]) => {
    if (idx.length) requestAnimationFrame(() => document.getElementById(`item-${prefix}-${idx[0]}`)?.focus());
  };

  const next = async () => {
    if (step === 'identification') {
      const errs = validateIdentification(state);
      setIdErrors(errs);
      if (errs.length) return;
      setBusy(true);
      try {
        const known = await publicQuestionnaireRepository.isKnownParticipant(token, normaliseCode(state.code), birth!);
        setState((s) => ({ ...s, known }));
        const newSteps = stepsFor(meta.instruments, known);
        goTo(newSteps.indexOf('identification') + 1);
      } catch (e) {
        setSubmitError(e);
      } finally { setBusy(false); }
      return;
    }
    if (step === 'personal') {
      const errs = validatePersonal(state.personal);
      setPersonalErrors(errs);
      if (errs.length) return;
    }
    if (step === 'CATCH' || step === 'NATGEN' || step === 'GES') {
      const miss = missingItems(state.answers[step]);
      if (miss.length) { setShowErrors(true); focusFirstMissing(step, miss); return; }
    }
    setSubmitError(null);
    goTo(stepIndex + 1);
  };

  const submit = async () => {
    if (state.difficulty == null) { setShowErrors(true); return; }
    setBusy(true); setSubmitError(null);
    try {
      await publicQuestionnaireRepository.submit(token, buildPayload(state, meta.instruments));
      dirty.current = false;
      navigate('/thanks', { replace: true });
    } catch (e) {
      setSubmitError(e);
    } finally { setBusy(false); }
  };

  const setAnswer = (instr: 'CATCH' | 'NATGEN' | 'GES', i: number, v: number) => {
    dirty.current = true;
    setState((s) => {
      const arr = [...s.answers[instr]];
      arr[i] = v;
      return { ...s, answers: { ...s.answers, [instr]: arr } };
    });
  };

  const isLast = step === 'difficulty';
  const progress = Math.round(((stepIndex + 1) / steps.length) * 100);

  return (
    <Shell>
      <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-8">
        <div className="mb-6 space-y-2">
          <div className="flex items-center justify-between text-sm text-slate-600">
            <span>{t('app.questionnaire.stepOf', { current: stepIndex + 1, total: steps.length })}</span>
            <span>{progress}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}
            aria-label={t('app.questionnaire.progress')}>
            <div className="h-full rounded-full bg-brand-600 transition-all" style={{ width: `${progress}%` }} />
          </div>
        </div>
        <h1 ref={topRef} tabIndex={-1} className="mb-5 text-xl font-semibold text-slate-900 outline-none sm:text-2xl">
          {['CATCH', 'NATGEN', 'GES'].includes(step) ? step : t(STEP_TITLE[step])}
        </h1>

        {step === 'language' && (
          <LanguageStep value={state.lang} options={available} onChange={(l) => { void changeLanguage(l, false); set({ lang: l }); }} />
        )}
        {step === 'identification' && <IdentificationStep state={state} set={set} errors={idErrors} />}
        {step === 'personal' && <PersonalStep value={state.personal} onChange={(p) => set({ personal: p })} errors={personalErrors} />}
        {(step === 'CATCH' || step === 'NATGEN') && (
          <LikertStep instrument={step} variant={variant} values={state.answers[step]} onChange={(i, v) => setAnswer(step, i, v)} showErrors={showErrors} />
        )}
        {step === 'GES' && (
          <GesStep values={state.answers.GES} observations={state.answers.gesObservations} showErrors={showErrors}
            onChange={(i, v) => setAnswer('GES', i, v)} onObservations={(v) => set({ answers: { ...state.answers, gesObservations: v } })} />
        )}
        {step === 'difficulty' && <DifficultyStep value={state.difficulty} onChange={(v) => set({ difficulty: v })} showErrors={showErrors} />}

        {showErrors && step !== 'difficulty' && (
          <Alert tone="danger" className="mt-5">{t('app.questionnaire.answerAll')}</Alert>
        )}
        {submitError != null && (
          <Alert tone="danger" className="mt-5" title={t('app.errors.title')}>
            {errorText(submitError)}
            {isLast && <p className="mt-1">{t('app.questionnaire.retrySafe')}</p>}
          </Alert>
        )}

        <div className="mt-8 flex items-center justify-between gap-3">
          {stepIndex > 0
            ? <Button variant="secondary" size="lg" onClick={() => goTo(stepIndex - 1)} disabled={busy} icon={<ChevronLeft className="size-5 rtl-flip" aria-hidden />}>{t('back')}</Button>
            : <span />}
          {isLast
            ? <Button size="lg" onClick={submit} loading={busy} icon={<Send className="size-5 rtl-flip" aria-hidden />} data-testid="q-submit">{t('submit')}</Button>
            : <Button size="lg" onClick={next} loading={busy} data-testid="q-next">{t('next')}<ChevronRight className="size-5 rtl-flip" aria-hidden /></Button>}
        </div>
      </div>
      <p className="mt-4 text-center text-xs text-slate-500">{t('app.questionnaire.privacyNote')}</p>
    </Shell>
  );
}
