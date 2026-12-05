import { defineConfig } from 'vitest/config';

// Database / RLS tests. They need a disposable PostgreSQL database (see tests/db/README.md).
export default defineConfig({
  test: {
    include: ['tests/db/**/*.test.ts'],
    environment: 'node',
    fileParallelism: false,
    testTimeout: 30000,
    hookTimeout: 60000,
  },
});
