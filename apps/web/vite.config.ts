import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

/** Mismo puerto que `WEB_ORIGIN` por defecto de la API (ver `specs/base-del-front.md`). */
const WEB_PORT = 5173

/**
 * La web llama a la API en su mismo origen (ver `specs/base-del-front.md`, "Conexión con la
 * API" y `docs/adr/0014-api-en-el-mismo-origen.md`): en desarrollo, Vite reenvía todo lo que
 * empieza con `/api` a la API, que corre en este puerto.
 */
const API_DEV_TARGET = 'http://localhost:3000'

/**
 * Umbrales de coverage (ver docs/adr/0012-estructura-del-front.md):
 * - 80 % global.
 * - 90 % en la lógica pura (domain, machines y utils), que es donde viven las reglas.
 */
const PURE_LOGIC_THRESHOLD = 90
const GLOBAL_THRESHOLD = 80

export default defineConfig({
  plugins: [react()],
  server: {
    port: WEB_PORT,
    strictPort: true,
    proxy: {
      '/api': API_DEV_TARGET,
    },
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/__test__/**/*.test.{ts,tsx}'],
    setupFiles: ['src/mocks/setupTests.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/**/__test__/**',
        'src/**/mocks/**',
        'src/**/types/**',
        'src/**/index.ts',
        'src/index.tsx',
        'src/**/*.d.ts',
      ],
      thresholds: {
        lines: GLOBAL_THRESHOLD,
        functions: GLOBAL_THRESHOLD,
        branches: GLOBAL_THRESHOLD,
        statements: GLOBAL_THRESHOLD,
        'src/**/{domain,machines,utils}/**': {
          lines: PURE_LOGIC_THRESHOLD,
          functions: PURE_LOGIC_THRESHOLD,
          branches: PURE_LOGIC_THRESHOLD,
          statements: PURE_LOGIC_THRESHOLD,
        },
      },
    },
  },
})
