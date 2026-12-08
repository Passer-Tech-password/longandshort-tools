import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    // The security-rules suite needs the Firebase emulator; it runs separately
    // via `npm run test:rules` (see vitest.rules.config.ts).
    exclude: ['node_modules/**', 'tests/rules/**'],
    environment: 'node',
    coverage: {
      provider: 'v8',
      include: ['src/engines/**', 'src/services/**', 'src/utils/**'],
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
