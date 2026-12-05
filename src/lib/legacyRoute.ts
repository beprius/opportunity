/**
 * Converts path URLs of OPPORTUNITY 1.x (…/q/<id>, …/validate/<id>) into the hash routes of this application.
 * GitHub Pages delivers them through 404.html as `?p=<path>`; servers with an SPA fallback deliver index.html directly.
 */
export function legacyRoute(href: string, base: string): string | null {
  const url = new URL(href);
  if (url.hash && url.hash !== '#' && url.hash !== '#/') return null;
  const p = url.searchParams.get('p');
  if (p) return p.startsWith('/') ? p : `/${p}`;
  // Servers with an SPA fallback (vite preview, custom hosting) deliver index.html for path URLs directly.
  if (url.pathname.startsWith(base)) {
    const rest = url.pathname.slice(base.length).replace(/^\/+/, '');
    if (rest && rest !== 'index.html') return `/${rest}`;
  }
  return null;
}
