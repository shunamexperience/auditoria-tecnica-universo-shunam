import { defineConfig } from 'vitest/config';

// Pruebas unitarias de la lógica pura (src/lib). No cargan Astro ni Wix.
export default defineConfig({
  esbuild: { jsx: 'automatic' },
  test: { include: ['tests/**/*.test.{ts,tsx}'], environment: 'node' },
});
