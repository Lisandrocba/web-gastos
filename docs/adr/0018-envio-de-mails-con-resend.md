# 0018. Envío de mails con Resend

- Estado: aceptada
- Fecha: 2027-01-02

## Contexto

LIS-16 necesita mandar el mail de verificación de email (y, más adelante, el de recuperación de
contraseña de LIS-19). Hace falta un proveedor de mails transaccionales para producción y una
forma de probar el flujo sin mandar mails de verdad en desarrollo y en los tests.

## Decisión

El envío de mails vive detrás de una única interfaz, `MailSender` (`shared/mail/mail-sender.ts`):
`send({ to, subject, html, text }): Promise<void>`, que lanza si no se pudo mandar. Según el
entorno (`config/mail.ts`):

- **Producción**: `createResendMailSender`, que manda con [Resend](https://resend.com) (SDK en
  JavaScript puro, usa `fetch`, sin binarios nativos). Necesita `RESEND_API_KEY` y `MAIL_FROM`.
- **Fuera de producción**: `createLogMailSender`, que escribe el mail en el log de la API (con el
  texto plano, que trae el link) para poder completar el flujo a mano.
- **Tests**: `createFakeMailSender` (`tests/helpers/fake-mail-sender.ts`), que guarda los mails
  mandados y permite sacar el token de un link sin tocar ningún proveedor real.

Los services solo conocen `MailSender`: cambiar de proveedor implica tocar solo
`resend-mail-sender.ts` y `config/mail.ts`.

## Alternativas consideradas

- **SMTP con Nodemailer**: no hace falta manejar un servidor SMTP propio ni sus credenciales;
  Resend ofrece una API HTTP más simple y con mejor entregabilidad por defecto.
- **Amazon SES**: requiere credenciales de AWS y una verificación de dominio más compleja; el
  proyecto no usa el resto del ecosistema de AWS.
- **Postmark**: alternativa equivalente a Resend; se descarta por no tener ya una cuenta ni
  necesidad de sus features específicos (plantillas, bounces avanzados).

## Consecuencias

- En producción, `RESEND_API_KEY` y `MAIL_FROM` pasan a ser variables obligatorias
  (`config/env.ts` falla al arrancar si faltan).
- El dominio del remitente (`MAIL_FROM`) tiene que estar verificado en Resend antes de desplegar.
- Fuera de producción no sale ningún mail real: el link de verificación se saca del log de la
  API (o, en tests, del doble `createFakeMailSender`).
- Sumar un mail nuevo (por ejemplo, el de recuperación de contraseña de LIS-19) no cambia esta
  decisión: arma su propio `Mail` y usa el mismo `MailSender`.
