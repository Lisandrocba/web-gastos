import { vi } from 'vitest'

import { buildApp } from '../../app.ts'
import type { PrismaClient } from '../../config/database.ts'
import { parseEnv, type Env } from '../../config/env.ts'

export function buildTestEnv(overrides: Partial<Record<keyof Env, string>> = {}): Env {
  return parseEnv({
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    DATABASE_URL: 'postgresql://test:test@localhost:5432/test',
    BETTER_AUTH_SECRET: 'secreto-de-test-con-mas-de-32-caracteres',
    BETTER_AUTH_URL: 'http://localhost:3000',
    WEB_ORIGIN: 'http://localhost:5173',
    ...overrides,
  })
}

/**
 * Cliente de Prisma falso: solo implementa lo que usan los tests.
 * Cada test puede redefinir los métodos que necesite con `mockResolvedValue`.
 */
export function createFakePrisma() {
  const fake = {
    $queryRaw: vi.fn().mockResolvedValue([{ '?column?': 1 }]),
    $disconnect: vi.fn().mockResolvedValue(undefined),
  }
  return { fake, prisma: fake as unknown as PrismaClient }
}

export async function buildTestApp(options: { env?: Env; prisma?: PrismaClient } = {}) {
  const prisma = options.prisma ?? createFakePrisma().prisma
  return buildApp({ env: options.env ?? buildTestEnv(), prisma })
}
