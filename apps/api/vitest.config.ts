import { defineConfig } from 'vitest/config'

/**
 * Umbrales de coverage (ver docs/adr/0006-testing-y-coverage.md):
 * - 80 % global.
 * - 90 % en los services, que es donde viven las reglas de negocio.
 */
const SERVICE_THRESHOLD = 90
const GLOBAL_THRESHOLD = 80

export default defineConfig({
  test: {
    include: ['src/tests/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: [
        'src/tests/**',
        'src/generated/**',
        'src/server.ts',
        'src/**/*.types.ts',
        'src/**/index.ts',
      ],
      thresholds: {
        lines: GLOBAL_THRESHOLD,
        functions: GLOBAL_THRESHOLD,
        branches: GLOBAL_THRESHOLD,
        statements: GLOBAL_THRESHOLD,
        'src/modules/**/*.service.ts': {
          lines: SERVICE_THRESHOLD,
          functions: SERVICE_THRESHOLD,
          branches: SERVICE_THRESHOLD,
          statements: SERVICE_THRESHOLD,
        },
      },
    },
  },
})
