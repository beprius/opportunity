import { lazy, Suspense, type ReactNode } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '@/auth/AuthProvider';
import { RequireAuth, RequireSupervisor } from '@/auth/guards';
import { ConfirmProvider, PageLoader, ToastProvider } from '@/components/ui';
import { AppLayout } from '@/layouts/AppLayout';
import { DataError } from '@/data/errors';
import { HomePage } from '@/features/public/HomePage';
import { LoginPage } from '@/features/auth/LoginPage';
import { RegisterPage } from '@/features/auth/RegisterPage';
import { CheckEmailPage } from '@/features/auth/CheckEmailPage';
import { LegacyValidatePage } from '@/features/auth/LegacyValidatePage';
import { AuthConfirmPage } from '@/features/auth/AuthConfirmPage';
import { ForgotPasswordPage } from '@/features/auth/ForgotPasswordPage';
import { ResetPasswordPage } from '@/features/auth/ResetPasswordPage';
import { TermsPage } from '@/features/public/TermsPage';
import { ThanksPage } from '@/features/public/ThanksPage';
import { NotFoundPage } from '@/features/public/NotFoundPage';
import { QuestionnaireRoute } from '@/features/questionnaire/QuestionnairePage';

// Private area split in lazy chunks (charts, PDF and spreadsheets are only loaded when needed).
const WelcomePage = lazy(() => import('@/features/activities/WelcomePage').then((m) => ({ default: m.WelcomePage })));
const ActivitiesPage = lazy(() => import('@/features/activities/ActivitiesPage').then((m) => ({ default: m.ActivitiesPage })));
const NewActivityPage = lazy(() => import('@/features/activities/NewActivityPage').then((m) => ({ default: m.NewActivityPage })));
const ActivityDetailPage = lazy(() => import('@/features/activities/ActivityDetailPage').then((m) => ({ default: m.ActivityDetailPage })));
const ResultsPage = lazy(() => import('@/features/results/ResultsPage').then((m) => ({ default: m.ResultsPage })));
const ResultDetailPage = lazy(() => import('@/features/results/ResultDetailPage').then((m) => ({ default: m.ResultDetailPage })));
const ProfilePage = lazy(() => import('@/features/profile/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const DocumentationPage = lazy(() => import('@/features/public/DocumentationPage').then((m) => ({ default: m.DocumentationPage })));
const TranslationsPage = lazy(() => import('@/features/translations/TranslationsPage').then((m) => ({ default: m.TranslationsPage })));
const AdminPage = lazy(() => import('@/features/admin/AdminPage').then((m) => ({ default: m.AdminPage })));

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        retry: (count, err) => !(err instanceof DataError && ['forbidden', 'not_found', 'invalid_link'].includes(err.code)) && count < 2,
      },
    },
  });
}

const S = ({ children }: { children: ReactNode }) => <Suspense fallback={<PageLoader />}>{children}</Suspense>;

export function AppRoutes() {
  return (
    <Routes>
      {/* public */}
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/validate" element={<CheckEmailPage />} />
      <Route path="/validate/:userId" element={<LegacyValidatePage />} />
      <Route path="/auth/confirm" element={<AuthConfirmPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/auth/reset-password" element={<ResetPasswordPage />} />
      <Route path="/terms" element={<TermsPage />} />
      <Route path="/thanks" element={<ThanksPage />} />
      <Route path="/q/:token" element={<QuestionnaireRoute />} />
      <Route path="/q/:token/s" element={<QuestionnaireRoute />} />

      {/* private */}
      <Route element={<RequireAuth><AppLayout /></RequireAuth>}>
        <Route path="/welcome" element={<S><WelcomePage /></S>} />
        <Route path="/activities" element={<S><ActivitiesPage /></S>} />
        <Route path="/activity/new" element={<S><NewActivityPage /></S>} />
        <Route path="/activity/:activityId" element={<S><ActivityDetailPage /></S>} />
        <Route path="/results" element={<S><ResultsPage /></S>} />
        <Route path="/result/:activityId" element={<S><ResultDetailPage /></S>} />
        <Route path="/profile" element={<S><ProfilePage /></S>} />
        <Route path="/documentation" element={<S><DocumentationPage /></S>} />
        <Route path="/translations" element={<RequireSupervisor><S><TranslationsPage /></S></RequireSupervisor>} />
        <Route path="/admin" element={<RequireSupervisor><S><AdminPage /></S></RequireSupervisor>} />
      </Route>
      <Route path="/sidebar" element={<Navigate to="/welcome" replace />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export function App({ queryClient }: { queryClient: QueryClient }) {
  return (
    <QueryClientProvider client={queryClient}>
      <HashRouter>
        <AuthProvider>
          <ToastProvider>
            <ConfirmProvider>
              <AppRoutes />
            </ConfirmProvider>
          </ToastProvider>
        </AuthProvider>
      </HashRouter>
    </QueryClientProvider>
  );
}
