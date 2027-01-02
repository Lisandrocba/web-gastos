import { escapeHtml } from '../../shared/utils/html.utils.ts'

export const VERIFICATION_EMAIL_SUBJECT = 'Confirmá tu email en Web Gastos'

const BRAND_NAME = 'Web Gastos'
const TITLE_TEXT = 'Confirmá tu email'
const BODY_TEXT =
  'Gracias por crear tu cuenta en Web Gastos. Para empezar a usarla, confirmá que este email es tuyo.'
const CONFIRM_BUTTON_TEXT = 'Confirmar email'
const HELP_TEXT = '¿No funciona el botón? Copiá el enlace y pegalo en tu navegador.'
const COPY_URL_TEXT = 'Copiar URL'
const IGNORE_TEXT = 'Si no creaste esta cuenta, podés ignorar este email.'
const AUTOMATED_TEXT = 'Este es un email automático de Web Gastos. No hace falta que lo respondas.'

interface VerificationEmailOptions {
  /** Nombre de la cuenta tal cual se guardó, sin escapar. */
  name: string
  /** Link de verificación, sin escapar (`{WEB_ORIGIN}/verificar-email?token=...`). */
  link: string
  expiresInHours: number
}

interface VerificationEmail {
  subject: string
  html: string
  text: string
}

/** "1 hora" con 1, "N horas" con cualquier otro valor. */
export function formatExpiration(hours: number): string {
  return hours === 1 ? '1 hora' : `${hours} horas`
}

/**
 * Arma el mail de verificación (HTML responsive + texto plano) según el diseño de Penpot
 * (ver `.claude/planes/LIS-16-mail.md`). El HTML nunca muestra el link como texto: solo como
 * destino de los dos `<a>` (el botón y "Copiar URL"); el texto plano sí trae la URL completa.
 */
export function buildVerificationEmail({
  name,
  link,
  expiresInHours,
}: VerificationEmailOptions): VerificationEmail {
  const escapedName = escapeHtml(name)
  const escapedLink = escapeHtml(link)
  const expiration = formatExpiration(expiresInHours)

  return {
    subject: VERIFICATION_EMAIL_SUBJECT,
    html: renderHtml({ name: escapedName, link: escapedLink, expiration }),
    text: renderText({ name, link, expiration }),
  }
}

function renderHtml({
  name,
  link,
  expiration,
}: {
  name: string
  link: string
  expiration: string
}): string {
  return `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="color-scheme" content="light" />
    <title>${TITLE_TEXT}</title>
    <style>
      @media (max-width: 480px) {
        .page { padding: 32px 16px !important; }
        .card { padding: 32px 16px !important; }
        .title { font-size: 24px !important; line-height: 1.3333 !important; }
      }
    </style>
  </head>
  <body style="margin:0;padding:0;background-color:#EBF3F8;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"
      style="background-color:#EBF3F8;">
      <tr>
        <td class="page" align="center" style="padding:64px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"
            style="max-width:640px;font-family:Inter,Arial,Helvetica,sans-serif;">
            <tr>
              <td align="center" style="padding-bottom:32px;font-size:18px;font-weight:600;line-height:1.5556;color:#4082AE;">
                ${BRAND_NAME}
              </td>
            </tr>
            <tr>
              <td class="card" style="background-color:#FFFFFF;border-radius:24px;padding:32px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                  ${renderMessage(name)}
                  ${renderAction(link, expiration)}
                  <tr><td style="border-top:1px solid #DBDBDB;font-size:0;line-height:0;padding-bottom:32px;">&nbsp;</td></tr>
                  ${renderAlternative(link)}
                </table>
              </td>
            </tr>
            ${renderFooter()}
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`
}

function renderMessage(name: string): string {
  return `<tr><td class="title" style="font-size:30px;font-weight:600;line-height:1.2;color:#2C2C2C;padding-bottom:16px;">${TITLE_TEXT}</td></tr>
                  <tr><td style="font-size:16px;line-height:1.75;color:#2C2C2C;padding-bottom:16px;">${renderGreeting(name)}</td></tr>
                  <tr><td style="font-size:16px;line-height:1.75;color:#2C2C2C;padding-bottom:32px;">${BODY_TEXT}</td></tr>`
}

function renderAction(link: string, expiration: string): string {
  return `<tr>
                    <td style="padding-bottom:8px;">
                      <a href="${link}" style="display:block;height:40px;line-height:40px;background-color:#67A1C7;border-radius:24px;text-align:center;text-decoration:none;font-size:16px;font-weight:500;color:#F8FBFD;">${CONFIRM_BUTTON_TEXT}</a>
                    </td>
                  </tr>
                  <tr><td align="center" style="font-size:12px;line-height:1.6667;color:#71717A;padding-bottom:32px;">${renderExpiration(expiration)}</td></tr>`
}

function renderAlternative(link: string): string {
  return `<tr><td style="font-size:14px;line-height:1.7143;color:#71717A;padding-bottom:4px;">${HELP_TEXT}</td></tr>
                  <tr><td style="font-size:14px;font-weight:500;line-height:1.7143;"><a href="${link}" style="color:#4082AE;text-decoration:underline;">${COPY_URL_TEXT}</a></td></tr>`
}

function renderFooter(): string {
  return `<tr>
              <td align="center" style="padding-top:32px;font-size:12px;line-height:1.6667;color:#71717A;">
                ${IGNORE_TEXT}<br />
                ${AUTOMATED_TEXT}
              </td>
            </tr>`
}

function renderGreeting(name: string): string {
  return `Hola, ${name}:`
}

function renderExpiration(expiration: string): string {
  return `El enlace vence en ${expiration}.`
}

function renderText({
  name,
  link,
  expiration,
}: {
  name: string
  link: string
  expiration: string
}): string {
  return [
    BRAND_NAME,
    TITLE_TEXT,
    renderGreeting(name),
    BODY_TEXT,
    `${CONFIRM_BUTTON_TEXT}: ${link}`,
    renderExpiration(expiration),
    `${IGNORE_TEXT}\n${AUTOMATED_TEXT}`,
  ].join('\n\n')
}
