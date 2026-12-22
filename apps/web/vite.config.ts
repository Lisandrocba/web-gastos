import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

/** Mismo puerto que `WEB_ORIGIN` por defecto de la API (ver `specs/base-del-front.md`). */
const WEB_PORT = 5173

/**
 * Umbral de coverage (ver docs/adr/0006-testing-y-coverage.md): 80 % global, igual que el resto
 * del repo. Acá no hay services, así que no aplica el umbral del 90 %.
 */
const GLOBAL_THRESHOLD = 80

export default defineConfig({
  plugins: [react()],
  server: {
    port: WEB_PORT,
    strictPort: true,
  },
  test: {
    environment: 'jsdom',
    include: ['src/tests/**/*.test.{ts,tsx}'],
    setupFiles: ['src/tests/setup.ts'],
    // Todavía no hay tests (los escribe tester-hu): sin esto, `yarn test` fallaría por no
    // encontrar ninguno. Inofensivo una vez que existan: vitest igual los corre.
    passWithNoTests: true,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/tests/**', 'src/main.tsx', 'src/**/*.d.ts'],
      thresholds: {
        lines: GLOBAL_THRESHOLD,
        functions: GLOBAL_THRESHOLD,
        branches: GLOBAL_THRESHOLD,
        statements: GLOBAL_THRESHOLD,
      },
    },
  },
})
