import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
    // simulace (drift, meióza, nádory) počítají vteřiny; na vytíženém počítači i přes výchozích 5 s
    testTimeout: 30000,
  },
});
