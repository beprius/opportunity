/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';

const base = process.env.BASE_PATH ?? '/';

/**
 * GitHub Pages has no server-side routing. The app uses hash routes (#/…); this 404 page converts any path URL
 * (e.g. QR codes of OPPORTUNITY 1.x pointing to …/q/<id>) into `<base>?p=<path>`, handled in src/main.tsx.
 */
function pagesFallback(): Plugin {
  return {
    name: 'opportunity-pages-404',
    apply: 'build',
    generateBundle() {
      const html = `<!doctype html><html><head><meta charset="utf-8"><title>OPPORTUNITY</title>
<meta name="robots" content="noindex"><script>
(function(){var b=${JSON.stringify(base)};var p=location.pathname;if(p.indexOf(b)===0)p=p.slice(b.length);
while(p.charAt(0)==='/')p=p.slice(1);var q=p?('?p='+encodeURIComponent('/'+p)):'';location.replace(b+q+location.hash);})();
</script></head><body><noscript>Redirecting… <a href="${base}">OPPORTUNITY</a></noscript></body></html>`;
      this.emitFile({ type: 'asset', fileName: '404.html', source: html });
      this.emitFile({ type: 'asset', fileName: '.nojekyll', source: '' });
    },
  };
}

// BASE_PATH is set by the GitHub Pages workflow to "/<repository-name>/".
// For a custom domain (or local development) it stays "/".
export default defineConfig({
  base,
  plugins: [react(), tailwindcss(), pagesFallback()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: {
    sourcemap: false,
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('node_modules/chart.js') || id.includes('react-chartjs-2')) return 'charts';
          if (id.includes('node_modules/jspdf') || id.includes('html2canvas') || id.includes('dompurify') || id.includes('fflate')) return 'pdf';
          if (id.includes('node_modules/@supabase')) return 'supabase';
          return undefined;
        },
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    env: { TZ: 'UTC' },
    include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.ts'],
    coverage: { provider: 'v8', include: ['src/core/**'] },
  },
});
