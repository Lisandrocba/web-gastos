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

  it('en producción falla sin RESEND_API_KEY, nombrando la variable', () => {
    const source = {
      ...requiredVariables,
      NODE_ENV: 'production',
      MAIL_FROM: 'Web Gastos <no-reply@tu-dominio.com>',
    }

    expect(() => parseEnv(source)).toThrow(/RESEND_API_KEY/)
  })

  it('en producción falla sin MAIL_FROM, nombrando la variable', () => {
    const source = { ...requiredVariables, NODE_ENV: 'production', RESEND_API_KEY: 're_123abc' }

    expect(() => parseEnv(source)).toThrow(/MAIL_FROM/)
  })

  it('en producción falla nombrando las dos variables si faltan las dos', () => {
    const source = { ...requiredVariables, NODE_ENV: 'production' }

    expect(() => parseEnv(source)).toThrow(/RESEND_API_KEY[\s\S]*MAIL_FROM/)
  })

  it('en producción falla sin GOOGLE_CLIENT_ID, nombrando la variable', () => {
    const source = {
      ...requiredVariables,
      NODE_ENV: 'production',
      RESEND_API_KEY: 're_123abc',
      MAIL_FROM: 'Web Gastos <no-reply@tu-dominio.com>',
      GOOGLE_CLIENT_SECRET: 'secret',
    }

    expect(() => parseEnv(source)).toThrow(/GOOGLE_CLIENT_ID/)
  })

  it('en producción falla sin GOOGLE_CLIENT_SECRET, nombrando la variable', () => {
    const source = {
      ...requiredVariables,
      NODE_ENV: 'production',
      RESEND_API_KEY: 're_123abc',
      MAIL_FROM: 'Web Gastos <no-reply@tu-dominio.com>',
      GOOGLE_CLIENT_ID: 'id',
    }

    expect(() => parseEnv(source)).toThrow(/GOOGLE_CLIENT_SECRET/)
  })

  it('en producción levanta si están RESEND_API_KEY, MAIL_FROM y las credenciales de Google', () => {
    const source = {
      ...requiredVariables,
      NODE_ENV: 'production',
      RESEND_API_KEY: 're_123abc',
      MAIL_FROM: 'Web Gastos <no-reply@tu-dominio.com>',
      GOOGLE_CLIENT_ID: 'id',
      GOOGLE_CLIENT_SECRET: 'secret',
    }

    const env = parseEnv(source)

    expect(env.RESEND_API_KEY).toBe('re_123abc')
    expect(env.MAIL_FROM).toBe('Web Gastos <no-reply@tu-dominio.com>')
  })

  it('fuera de producción levanta sin RESEND_API_KEY ni MAIL_FROM', () => {
    const env = parseEnv(requiredVariables)

    expect(env.NODE_ENV).toBe('development')
    expect(env.RESEND_API_KEY).toBeUndefined()
    expect(env.MAIL_FROM).toBeUndefined()
  })
})
