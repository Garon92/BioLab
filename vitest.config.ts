import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
    // styly jinak Vitest nahrazuje prázdným textem; barvy kontroluje src/styles/tokens.test.ts
    css: { include: [/tokens\.css/] },
    // simulace (drift, meióza, nádory) počítají vteřiny; na vytíženém počítači i přes výchozích 5 s
    testTimeout: 30000,
  },
});
