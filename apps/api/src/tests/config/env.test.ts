import { describe, expect, it } from 'vitest'

import { parseEnv } from '../../config/env.ts'

const requiredVariables = {
  DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
  BETTER_AUTH_SECRET: 'x'.repeat(32),
  BETTER_AUTH_URL: 'http://localhost:3000',
  WEB_ORIGIN: 'http://localhost:5173',
}

describe('parseEnv', () => {
  it('completa los valores por defecto cuando no vienen', () => {
    const env = parseEnv(requiredVariables)

    expect(env).toMatchObject({
      NODE_ENV: 'development',
      HOST: '0.0.0.0',
      PORT: 3000,
      LOG_LEVEL: 'info',
    })
  })

  it('convierte el puerto a número', () => {
    expect(parseEnv({ ...requiredVariables, PORT: '8080' }).PORT).toBe(8080)
  })

  it('trata las variables vacías como si no estuvieran', () => {
    const env = parseEnv({ ...requiredVariables, GOOGLE_CLIENT_ID: '', PORT: '' })

    expect(env.GOOGLE_CLIENT_ID).toBeUndefined()
    expect(env.PORT).toBe(3000)
  })

  it('falla indicando qué variables están mal', () => {
    const invalidSource = { ...requiredVariables, BETTER_AUTH_SECRET: 'corto', DATABASE_URL: '' }

    expect(() => parseEnv(invalidSource)).toThrow(
      /BETTER_AUTH_SECRET[\s\S]*DATABASE_URL|DATABASE_URL[\s\S]*BETTER_AUTH_SECRET/,
    )
  })
})
