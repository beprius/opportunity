/** Centralised runtime configuration (Vite env variables, injected at build time). */
function required(name: string, value: string | undefined): string {
  if (!value) {
    // Shown on screen by ConfigErrorScreen instead of a blank page.
    throw new ConfigError(`Missing environment variable ${name}. Copy .env.example to .env.local (or configure the GitHub Actions variables).`);
  }
  return value;
}

export class ConfigError extends Error {}

export interface AppConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  /** Public base URL of the app, always ending with "/". Used for QR codes and e-mail redirects. */
  publicSiteUrl: string;
}

let cached: AppConfig | null = null;

export function getConfig(): AppConfig {
  if (cached) return cached;
  const site = import.meta.env.VITE_PUBLIC_SITE_URL || `${window.location.origin}${import.meta.env.BASE_URL}`;
  cached = {
    supabaseUrl: required('VITE_SUPABASE_URL', import.meta.env.VITE_SUPABASE_URL),
    supabaseAnonKey: required('VITE_SUPABASE_ANON_KEY', import.meta.env.VITE_SUPABASE_ANON_KEY),
    publicSiteUrl: site.endsWith('/') ? site : `${site}/`,
  };
  return cached;
}

/** Absolute URL of an in-app route (HashRouter). */
export function appUrl(route: string): string {
  return `${getConfig().publicSiteUrl}#${route.startsWith('/') ? route : `/${route}`}`;
}
