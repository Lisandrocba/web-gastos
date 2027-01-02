import { describe, expect, it } from 'vitest'

import { EMAIL_VERIFICATION_EXPIRES_IN_HOURS } from '../../config/auth.config.ts'
import {
  buildVerificationEmail,
  formatExpiration,
  VERIFICATION_EMAIL_SUBJECT,
} from '../../modules/auth/verification-email.ts'

const LINK = 'http://localhost:5173/verificar-email?token=abc123'

function buildEmail(
  overrides: Partial<{ name: string; link: string; expiresInHours: number }> = {},
) {
  return buildVerificationEmail({
    name: 'Ana',
    link: LINK,
    expiresInHours: EMAIL_VERIFICATION_EXPIRES_IN_HOURS,
    ...overrides,
  })
}

/** Saca todos los `href="..."` del HTML, en orden de aparición. */
function extractHrefs(html: string): string[] {
  return [...html.matchAll(/href="([^"]*)"/g)].map((match) => match[1] ?? '')
}

/** El HTML sin los atributos `href`, para chequear si el link queda visible como texto. */
function htmlWithoutHrefAttributes(html: string): string {
  return html.replace(/href="[^"]*"/g, '')
}

const FIXED_HTML_TEXTS = [
  'Web Gastos',
  'Confirmá tu email',
  'Hola, Ana:',
  'Gracias por crear tu cuenta en Web Gastos. Para empezar a usarla, confirmá que este email es tuyo.',
  'Confirmar email',
  'El enlace vence en 1 hora.',
  '¿No funciona el botón? Copiá el enlace y pegalo en tu navegador.',
  'Copiar URL',
  'Si no creaste esta cuenta, podés ignorar este email.',
  'Este es un email automático de Web Gastos. No hace falta que lo respondas.',
]

const FIXED_TEXT_PLAIN_TEXTS = [
  'Web Gastos',
  'Confirmá tu email',
  'Hola, Ana:',
  'Gracias por crear tu cuenta en Web Gastos. Para empezar a usarla, confirmá que este email es tuyo.',
  'El enlace vence en 1 hora.',
  'Si no creaste esta cuenta, podés ignorar este email.',
  'Este es un email automático de Web Gastos. No hace falta que lo respondas.',
]

describe('buildVerificationEmail', () => {
  it('arma el asunto "Confirmá tu email en Web Gastos"', () => {
    expect(buildEmail().subject).toBe('Confirmá tu email en Web Gastos')
    expect(VERIFICATION_EMAIL_SUBJECT).toBe('Confirmá tu email en Web Gastos')
  })

  it.each(FIXED_HTML_TEXTS)('el HTML incluye el texto "%s"', (text) => {
    expect(buildEmail().html).toContain(text)
  })

  it.each(FIXED_TEXT_PLAIN_TEXTS)('el texto plano incluye el texto "%s"', (text) => {
    expect(buildEmail().text).toContain(text)
  })

  it('el texto plano no incluye el bloque del botón', () => {
    const { text } = buildEmail()

    expect(text).not.toContain('¿No funciona el botón?')
    expect(text).not.toContain('Copiar URL')
  })

  it('el texto plano reemplaza el botón por "Confirmar email: " seguido de la URL completa', () => {
    expect(buildEmail({ link: LINK }).text).toContain(`Confirmar email: ${LINK}`)
  })

  it('el HTML tiene exactamente dos links al link de verificación (botón y "Copiar URL")', () => {
    const hrefs = extractHrefs(buildEmail({ link: LINK }).html)

    expect(hrefs).toEqual([LINK, LINK])
  })

  it('no muestra la URL como texto visible en el HTML', () => {
    const { html } = buildEmail({ link: LINK })

    expect(htmlWithoutHrefAttributes(html)).not.toContain(LINK)
  })

  it('escapa el nombre en el saludo del HTML y no lo interpreta como HTML', () => {
    const { html } = buildEmail({ name: '<b>Ana</b> & "Co"' })

    expect(html).toContain('Hola, &lt;b&gt;Ana&lt;/b&gt; &amp; &quot;Co&quot;:')
    expect(html).not.toContain('<b>Ana</b>')
  })

  it('en el texto plano el nombre va tal cual, sin escapar', () => {
    const { text } = buildEmail({ name: '<b>Ana</b> & "Co"' })

    expect(text).toContain('Hola, <b>Ana</b> & "Co":')
  })

  it('el vencimiento mostrado sale del mismo valor que el vencimiento real del token', () => {
    const { html } = buildEmail({ expiresInHours: EMAIL_VERIFICATION_EXPIRES_IN_HOURS })

    expect(html).toContain(
      `El enlace vence en ${formatExpiration(EMAIL_VERIFICATION_EXPIRES_IN_HOURS)}.`,
    )
  })

  it('tiene el @media (max-width: 480px) para celulares', () => {
    expect(buildEmail().html).toContain('@media (max-width: 480px)')
  })

  it('la línea divisoria usa #DBDBDB', () => {
    expect(buildEmail().html).toContain('#DBDBDB')
  })
})

describe('formatExpiration', () => {
  it('devuelve "1 hora" con 1', () => {
    expect(formatExpiration(1)).toBe('1 hora')
  })

  it('devuelve "N horas" con cualquier otro valor', () => {
    expect(formatExpiration(2)).toBe('2 horas')
  })
})
