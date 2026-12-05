import { defineConfig, devices } from '@playwright/test';
import { existsSync } from 'node:fs';

// E2E tests run against the production build (vite preview) with a MOCKED Supabase API (tests/e2e/mockSupabase.ts):
// no real project, no real data. The mock host is never contacted (requests are intercepted by page.route).
const PORT = 4173;
const BASE_PATH = '/opportunity-2.0/';
const chromium = '/opt/pw-browsers/chromium';

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}${BASE_PATH}`,
    trace: 'off',
    ...(existsSync(chromium) && !process.env.CI ? { launchOptions: { executablePath: chromium } } : {}),
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] }, grep: /@mobile/ },
  ],
  webServer: {
    command: `npx vite build && npx vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}${BASE_PATH}`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    env: {
      BASE_PATH,
      VITE_SUPABASE_URL: 'https://mock-project.supabase.test',
      VITE_SUPABASE_ANON_KEY: 'e2e-anon-key-not-a-secret',
      VITE_PUBLIC_SITE_URL: `http://localhost:${PORT}${BASE_PATH}`,
    },
  },
});
