# 0017. Errores de Better Auth con la forma de la API

- Estado: aceptada
- Fecha: 2027-01-02

## Contexto

Better Auth responde sus errores como `{ code, message }`, en inglés y sin el `error` anidado
que usa el resto de la API (`{ error: { code, message, details? } }`,
`shared/schemas/error-response.schema.ts`). LIS-16 necesita que el front reconozca los errores de
`/api/auth/*` (registro, login, verificación, reenvío) igual que los del resto de los módulos,
sin mantener una tabla de equivalencias de `code`.

## Decisión

`modules/auth/auth-errors.ts` traduce cada respuesta de Better Auth antes de que salga de la API:

- Conserva el `status` y el `code` originales.
- Cambia el `message` por su versión en español de `AUTH_ERROR_MESSAGES`, una tabla con un
  mensaje por `code` (la misma que documenta `specs/auth.md`, sección "Errores").
- Un `code` que no está en la tabla (un flujo de Better Auth que todavía no se especificó)
  conserva su `status` y su `code`, con el mensaje genérico "No pudimos completar la operación".
- Un 5xx nunca expone su mensaje real: siempre responde `INTERNAL_SERVER_ERROR` con un mensaje
  genérico; el original solo va al log.
- El 429 del límite de intentos no trae `code` (solo `{ message }`): se traduce siempre a
  `TOO_MANY_REQUESTS`.

`modules/auth/auth.controller.ts` aplica esta traducción a toda respuesta no exitosa de
`auth.handler`, conservando las cabeceras (por ejemplo `X-Retry-After`) salvo
`content-length`/`content-type`, que Fastify arma de nuevo para el cuerpo traducido.

## Alternativas consideradas

- **Mantener los errores de Better Auth tal cual**: el front necesitaría dos formas de error
  distintas (`{ code, message }` para auth, `{ error: { code, message } }` para el resto) y una
  tabla de traducción de mensajes en el cliente.
- **Una tabla de equivalencias en el front**: duplica en el cliente lo que ya sabe el back sobre
  cada `code`, y hay que mantenerla sincronizada con cada versión de Better Auth.

## Consecuencias

- Un flujo nuevo de Better Auth (por ejemplo, el reset de contraseña de LIS-19) suma sus
  `code` y mensajes a `AUTH_ERROR_MESSAGES`; si no lo hace, sigue respondiendo con el mensaje
  genérico en vez de romper.
- Subir la versión de Better Auth puede agregar o cambiar `code` sin que la API deje de responder
  con una forma válida: en el peor caso, el mensaje es el genérico hasta que se sume a la tabla.
- El cliente HTTP del front usa la misma `errorResponseSchema` para todos los módulos, incluido
  auth.
