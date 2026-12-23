import { defineConfig } from 'vitest/config'

/**
 * Coverage igual al de `packages/shared` (ver docs/adr/0012-estructura-del-front.md): todo este
 * paquete es infraestructura o lógica pura, sin pantallas que bajen el promedio.
 */
const COVERAGE_THRESHOLD = 90

export default defineConfig({
  test: {
    environment: 'node',
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/index.ts', 'src/testing/**', 'src/tests/**'],
      thresholds: {
        lines: COVERAGE_THRESHOLD,
        functions: COVERAGE_THRESHOLD,
        branches: COVERAGE_THRESHOLD,
        statements: COVERAGE_THRESHOLD,
      },
    },
  },
})
