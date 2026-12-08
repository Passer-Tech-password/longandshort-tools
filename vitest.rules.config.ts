import { defineConfig } from 'vitest/config';
import path from 'node:path';

/**
 * Configuration for the Firestore security-rules tests.
 *
 * These run against the Firestore emulator, so they are kept separate from the
 * default unit run (which must stay emulator-free). Execute via:
 *
 *   npm run test:rules
 */
export default defineConfig({
  test: {
    include: ['tests/rules/**/*.test.ts'],
    environment: 'node',
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
