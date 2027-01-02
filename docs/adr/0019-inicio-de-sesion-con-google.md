# 0019. Inicio de sesión con Google

- Estado: aceptada
- Fecha: 2027-01-02

## Contexto

LIS-17 habilita el login con Google (ADR 0003) y define su contrato (`specs/auth.md`, "Inicio de
sesión con Google"). Better Auth ya trae el flujo OAuth completo, pero con defaults que no sirven
tal cual: vuelve a la API y no a la web, no exige email verificado, acepta un `idToken` que no
vamos a usar, guarda el access token en texto plano y vincula una cuenta existente con reglas más
laxas que las que necesitamos. Hay tres decisiones que cuesta revertir una vez que alguien use el
login con Google en producción.

## Decisión

1. **Vinculación automática solo con los dos emails verificados.** Una cuenta existente con
   email y contraseña se vincula a Google sin pedir confirmación solo si la cuenta local está
   verificada y Google informa el email de la persona como verificado
   (`account.accountLinking.requireLocalEmailVerified: true`, sin sumar `google` a
   `trustedProviders`). Si no se cumple alguna de las dos, la vuelta responde
   `ACCOUNT_NOT_LINKED` y no toca la cuenta existente.
2. **La vuelta siempre redirige a la web con un `code` propio, sin textos.** `GET
/api/auth/callback/google` nunca responde JSON: en éxito va a `callbackURL` (o
   `newUserCallbackURL`) con la cookie de sesión; en error, a la página de error con
   `?error=<CODE>`, uno de cuatro valores cerrados (`GOOGLE_SIGN_IN_CANCELLED`,
   `ACCOUNT_NOT_LINKED`, `EMAIL_NOT_VERIFIED`, `GOOGLE_SIGN_IN_FAILED`) y sin
   `error_description` ni ningún otro texto de Better Auth o de Google.
3. **`GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET` son obligatorias en producción.** Matiza el ADR
   0003 ("Google se habilita solo si están las variables"): eso ahora vale solo fuera de
   producción. Un despliegue sin esas dos variables no levanta, en vez de mostrar un botón que
   responde `404 PROVIDER_NOT_FOUND`.

Además, sin ser decisiones que cuesten revertir: verificar el email sigue siendo obligatorio con
Google (cuenta nueva sin verificar = mismo tratamiento que el registro con email, con mail y sin
sesión); solo se acepta el flujo con redirect (`disableIdTokenSignIn: true`, la app mobile lo
necesitará más adelante); el access token se guarda cifrado (`encryptOAuthTokens: true`) y no se
pide refresh token, porque Google solo identifica a la persona.

## Alternativas consideradas

- **Vincular con solo uno de los dos emails verificados** (por ejemplo, confiando en Google con
  `trustedProviders: ['google']` y sin pedir que la cuenta local esté verificada): abre un
  pre-account takeover, alguien prepara una cuenta con el email de otra persona y espera a que la
  dueña real entre con Google para quedarse con esa cuenta.
- **Dejar que la vuelta muestre la página de error por defecto de Better Auth** (HTML, con
  `error_description` en inglés): no es parte de la web, no está en español y expone detalles de
  Better Auth que pueden cambiar de versión en versión.
- **Dejar `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` opcionales en producción:** un despliegue sin
  ellas levantaría con un botón "Continuar con Google" que siempre responde 404, en vez de fallar
  al arrancar con un mensaje claro.

## Consecuencias

- Una persona que registra una cuenta con el email de otra (sin verificarlo) y después intenta
  entrar con la cuenta de Google real de esa persona no consigue vincularla: tiene que entrar con
  su email y contraseña, donde una cuenta sin verificar reenvía el mail de verificación (mismo
  camino que LIS-16).
- La web (LIS-22) mantiene una lista cerrada de cuatro mensajes para los `code` de la vuelta, sin
  depender de los mensajes en inglés de Better Auth.
- Los entornos de desarrollo y de test no necesitan credenciales de Google reales: fuera de
  producción, sin `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET`, la API levanta igual y el login con
  Google responde `404 PROVIDER_NOT_FOUND`. Cada dev crea su propio cliente OAuth de desarrollo
  (ver README, "Probar la API").
