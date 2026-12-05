import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { App, createQueryClient } from './App';
import { ConfigError, getConfig } from './config/env';
import { initI18n, setOverrides } from './i18n';
import { translationRepository } from './data/translationRepository';
import { legacyRoute } from './lib/legacyRoute';

function ConfigErrorScreen({ message }: { message: string }) {
  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', maxWidth: 640, margin: '10vh auto', padding: 24 }}>
      <h1>OPPORTUNITY – configuration error</h1>
      <p>The application was built without its public configuration (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY).</p>
      <pre style={{ whiteSpace: 'pre-wrap', background: '#f1f5f9', padding: 12 }}>{message}</pre>
      <p>See docs/DEPLOYMENT.md.</p>
    </main>
  );
}

/**
 * Legacy deep links: OPPORTUNITY 1.x used path URLs (…/q/<id>). GitHub Pages serves 404.html for them, which
 * redirects to `?p=<path>`; here it is converted into the hash route used by this application.
 */
function migrateLegacyPath() {
  const base = import.meta.env.BASE_URL;
  const route = legacyRoute(window.location.href, base);
  if (route) window.history.replaceState(null, '', `${base}#${route}`);
}

async function bootstrap() {
  const root = createRoot(document.getElementById('root')!);
  try {
    getConfig();
  } catch (e) {
    root.render(<ConfigErrorScreen message={e instanceof ConfigError ? e.message : String(e)} />);
    return;
  }
  migrateLegacyPath();
  await initI18n();
  // Supervisor-edited texts (non-blocking: the original texts are shown if this fails).
  translationRepository.overrides().then(setOverrides).catch(() => undefined);
  root.render(
    <StrictMode>
      <App queryClient={createQueryClient()} />
    </StrictMode>,
  );
}

void bootstrap();
