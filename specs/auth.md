# Autenticación

> Estado: en curso
> HUs: LIS-16 (registro con verificación de email, inicio de sesión con email y contraseña,
> "quién soy"), LIS-17 (inicio de sesión con Google)

## Objetivo

Que una persona pueda crear su cuenta con email y contraseña, confirmar que el email es suyo,
entrar con esos datos y que la web sepa quién es la persona logueada. También puede registrarse
o entrar con su cuenta de Google; si ya tenía cuenta con ese email, entra a la misma. Es la
puerta de entrada a todo lo demás: espacios, miembros y gastos necesitan un usuario con sesión.

El registro, la verificación, el login y la sesión los resuelve Better Auth
([ADR 0003](../docs/adr/0003-better-auth-para-autenticacion.md)) bajo `/api/auth/*`. Esta spec
fija el contrato que ve el cliente: qué datos se aceptan, qué se responde y con qué errores,
incluido lo que agregamos encima de Better Auth (reglas del nombre y de la contraseña, el mail de
verificación, forma y textos de los errores, límite de intentos y el endpoint "quién soy").

## Reglas de negocio

### Registro

- Se registra con **nombre, email y contraseña**. Los tres son obligatorios.
- **Email**:
  - Tiene que tener formato de email válido.
  - Se guarda **en minúsculas**: `Ana@Example.com` y `ana@example.com` son la misma cuenta.
  - No se recortan espacios: un email con espacios adelante o atrás es inválido (el front los
    recorta antes de mandarlo).
  - Es **único**: no puede haber dos cuentas con el mismo email (sin importar mayúsculas).
- **Contraseña**:
  - Entre **8 y 128 caracteres**, ambos incluidos.
  - Con **al menos una letra y al menos un número**. Cuentan como letra las de cualquier idioma
    (incluidas `ñ` y las acentuadas); como número, los dígitos `0` a `9`. No se exigen
    mayúsculas ni símbolos.
  - Esta regla vale para toda contraseña nueva (registro ahora; recuperación de contraseña en
    LIS-19 y cambio de contraseña en LIS-20 la tienen que usar igual). No se aplica al iniciar
    sesión.
- **Nombre**: se recortan los espacios de adelante y atrás; después del recorte tiene que tener
  entre **1 y 100 caracteres**.
- Si hay más de un problema, se informa uno solo, en este orden: datos faltantes o de otro tipo,
  nombre, largo de la contraseña, composición de la contraseña.
- El registro **no inicia sesión**. La cuenta queda con el email sin verificar y se manda el
  mail de verificación (ver "Mail de verificación").
- **Email ya registrado**: la respuesta es **igual** a la de un registro nuevo (mismo status y
  misma forma), para no revelar qué emails tienen cuenta. No se crea otro usuario, no cambia la
  contraseña de la cuenta existente y no se manda ningún mail.
- Si el mail no se puede mandar (falla el proveedor), la cuenta se crea igual y la respuesta no
  cambia: se puede pedir otro mail (ver "Reenvío").

### Verificación de email

- El link del mail lleva a la página `/verificar-email?token=<token>` de la web. Esa página
  (LIS-22) llama a `GET /api/auth/verify-email?token=<token>` y muestra el resultado.
- El token vence a la **1 hora** de creado.
- Con un token válido, la cuenta queda verificada **y se inicia sesión**: la respuesta deja la
  cookie de sesión.
- Si la cuenta ya estaba verificada, responde éxito sin crear otra sesión.
- Un token vencido, adulterado o de una cuenta que ya no existe responde error (ver tabla) y no
  verifica nada.

### Reenvío del mail

- Al iniciar sesión con email y contraseña **correctos** y la cuenta sin verificar, se responde
  `403 EMAIL_NOT_VERIFIED` y se manda un mail de verificación nuevo.
- También se puede pedir con `POST /api/auth/send-verification-email` y el email. Sin sesión
  responde **siempre** éxito (exista o no la cuenta, esté o no verificada) y tarda al menos
  medio segundo, para no revelar qué emails tienen cuenta; el mail solo sale si la cuenta existe
  y no está verificada.
- Cada mail nuevo trae un token nuevo; los anteriores siguen valiendo hasta que vencen.

### Inicio de sesión

- Se entra con email y contraseña. El email se compara en minúsculas.
- Si los datos son correctos y la cuenta está verificada, se crea una sesión nueva y la
  respuesta deja la cookie de sesión.
- Si el email no existe o la contraseña no coincide, la respuesta es **la misma** (mismo status,
  `code` y mensaje): nunca dice cuál de los dos datos falló.
- Con los datos correctos y la cuenta sin verificar, no se inicia sesión (ver "Reenvío").
- Una cuenta creada solo con Google (sin contraseña) no puede entrar con email y contraseña:
  responde el mismo error de credenciales inválidas.

### Inicio de sesión con Google

El mismo flujo sirve para registrarse y para entrar: la persona no elige, la API decide según el
email que devuelve Google.

**Flujo** (lo arranca la web, LIS-22):

1. La web pide `POST /api/auth/sign-in/social` con `provider: "google"`. La API responde la
   dirección de Google a la que hay que llevar al navegador y deja una cookie del flujo
   (`HttpOnly`, vence a los 5 minutos) que ata la vuelta de Google a este navegador.
2. La web lleva al navegador a esa dirección. Google muestra siempre el selector de cuenta (aunque
   haya una sola sesión de Google abierta), para poder entrar con otra cuenta en una computadora
   compartida. Se piden solo el email, el nombre y la foto.
3. Google vuelve a `GET /api/auth/callback/google`. La API valida la vuelta, crea o encuentra la
   cuenta, deja la cookie de sesión si corresponde y **redirige** al navegador a una página de la
   web: la de éxito o la de error (ver "Vuelta a la web").
4. Hay 5 minutos para completar el paso en Google. Una vuelta sin la cookie del flujo (otro
   navegador, o pasó ese tiempo), con un `state` que no corresponde o repetida termina en error y
   no inicia sesión.

**Cuenta nueva** (no hay ninguna cuenta con ese email):

- Se crea la cuenta con el email de Google en minúsculas, la forma de entrar Google y, si el
  email de Google está verificado, la cuenta queda **verificada y con sesión**. No se manda
  ningún mail.
- **Nombre**: el de Google, con los espacios de adelante y atrás recortados y cortado a 100
  caracteres (la misma regla de largo del registro). Si Google no manda nombre o queda vacío, se
  usa la parte del email anterior a la `@`.
- **Foto**: la URL de la foto de perfil de Google, tal cual la manda; `null` si no tiene.
- La cuenta no tiene contraseña: no puede entrar con email y contraseña (ver "Inicio de sesión").

**Cuenta existente con el mismo email** (vinculación):

- El email se compara en minúsculas. Nunca se crea una segunda cuenta con el mismo email.
- Si la cuenta ya tiene Google vinculado (la misma cuenta de Google), entra y se crea una sesión.
- Si la cuenta no tiene Google vinculado, se vincula **automáticamente** y se crea una sesión,
  solo si se cumplen las dos condiciones:
  - la cuenta existente tiene el email **verificado**, y
  - Google informa el email como **verificado**.
- Si alguna de las dos no se cumple, **no se vincula ni se inicia sesión** y vuelve con el error
  `ACCOUNT_NOT_LINKED`. Así nadie puede preparar una cuenta con un email
  ajeno y contraseña propia esperando que la dueña real entre con Google. La persona puede entrar
  con email y contraseña, que si la cuenta no está verificada le reenvía el mail (ver "Reenvío").
- Al vincular, la cuenta conserva su nombre, su foto, su email y su contraseña. Después puede entrar de las dos formas.
- La cuenta de Google se identifica por su id en Google, no por el email: si la persona cambia
  el email de su cuenta de Google, sigue entrando a la misma cuenta.

**Email de Google sin verificar** (Google lo informa muy pocas veces, pero puede pasar):

- Verificar el email sigue siendo obligatorio para entrar. Si la cuenta es nueva, se crea sin
  verificar, **no** se inicia sesión, se manda el mail de verificación de siempre (ver "Mail de
  verificación") y vuelve con el error `EMAIL_NOT_VERIFIED`.
- Si la cuenta ya existía con Google vinculado y sin verificar, pasa lo mismo: mail nuevo y error
  `EMAIL_NOT_VERIFIED`.
- Al verificar con el link del mail, la cuenta queda verificada y con sesión, como en el registro
  con email.

**Vuelta a la web**:

- En éxito, el navegador vuelve a `callbackURL`; si la cuenta se acaba de crear y se mandó
  `newUserCallbackURL`, vuelve a esa. Sin `callbackURL`, vuelve al inicio de la web
  (`{WEB_ORIGIN}/`).
- En error, vuelve a `errorCallbackURL` con `?error=<CODE>` agregado; sin `errorCallbackURL`, a
  `{WEB_ORIGIN}/login?error=<CODE>`. Si la dirección ya traía otros parámetros, se conservan.
- Las tres direcciones tienen que ser del origen de la web (`WEB_ORIGIN`) o de la propia API; si
  no, el `POST` responde `403` (ver tabla de errores). Conviene mandarlas absolutas: una
  dirección relativa se resuelve contra `BETTER_AUTH_URL`, que en desarrollo es la API y no la
  web.
- La vuelta de Google **nunca** responde JSON: cualquier falla, incluida una inesperada, termina
  en un redirect a la página de error con un `code` de la tabla "Errores de la vuelta de Google".
  No se agrega ningún texto a la dirección: el mensaje lo pone la web según el `code`.

**Qué no se acepta**:

- Otros proveedores (Apple, Microsoft, etc.): responden `404 PROVIDER_NOT_FOUND`.
- Entrar mandando un token de Google obtenido por la web (`idToken`): responde
  `404 ID_TOKEN_NOT_SUPPORTED`. Solo vale el flujo con redirect.
- Los demás campos que acepta el pedido (`scopes`, `loginHint`, `additionalParams`,
  `additionalData`, `requestSignUp`, `disableRedirect`) no forman parte de este contrato.

### Contraseñas

- Nunca se guardan en texto plano: se guarda solo un hash (scrypt, con sal aleatoria).
- Nunca se devuelven: ninguna respuesta de la API incluye la contraseña ni su hash.

### Sesión

- La sesión viaja en la cookie `better-auth.session_token`, `HttpOnly`, `SameSite=Lax`, que el
  navegador manda sola (la web llama a la API en su mismo origen,
  [ADR 0014](../docs/adr/0014-api-en-el-mismo-origen.md)).
- Solo se crea sesión al iniciar sesión con la cuenta verificada, al verificar el email o al
  entrar con Google con la cuenta verificada (LIS-17). La sesión de Google es igual a las otras:
  misma cookie, misma duración.
- Cada sesión queda guardada en la base con su vencimiento, la IP y el navegador desde donde se
  abrió.
- Duración, renovación y cierre de sesión: los define LIS-18. Hasta entonces rigen los valores
  de Better Auth (7 días, se renueva una vez por día de uso).

### Mail de verificación

Diseño en Penpot: boards "Email · Verificar cuenta" (escritorio, 640 px) y "Email · Verificar
cuenta · Celular" (375 px). Un solo mail responsive, con versión HTML y versión en texto plano.

- **Remitente**: el configurado en `MAIL_FROM`.
- **Destinatario**: el email de la cuenta.
- **Asunto**: "Confirmá tu email en Web Gastos".
- **Textos de la versión HTML**, en este orden:
  1. "Web Gastos" (marca).
  2. "Confirmá tu email" (título).
  3. "Hola, {nombre}:" con el nombre de la cuenta tal cual se guardó. En la versión HTML, el
     nombre se muestra como texto: si trae `<`, `>`, `&` o comillas, no se interpreta como HTML.
  4. "Gracias por crear tu cuenta en Web Gastos. Para empezar a usarla, confirmá que este email
     es tuyo."
  5. Botón "Confirmar email", que abre el link de verificación.
  6. "El enlace vence en 1 hora." (sale del mismo valor que el vencimiento real del token).
  7. "¿No funciona el botón? Copiá el enlace y pegalo en tu navegador."
  8. Link subrayado "Copiar URL", que apunta al mismo link de verificación que el botón. La URL
     no se muestra como texto en el HTML. Los clientes de mail no ejecutan JavaScript, así que
     no copia al portapapeles: se copia con clic derecho o manteniendo apretado ("Copiar
     dirección del enlace"), y un clic lo abre igual que el botón.
  9. "Si no creaste esta cuenta, podés ignorar este email."
  10. "Este es un email automático de Web Gastos. No hace falta que lo respondas."
- **Versión en texto plano**: los mismos textos sin el bloque del botón (puntos 5, 7 y 8), que
  se reemplaza por "Confirmar email: " seguido de la URL completa.
- **Link**: `{WEB_ORIGIN}/verificar-email?token=<token>`. En el HTML es el destino del botón y
  de "Copiar URL"; en el texto plano aparece completo.
- **Celular** (pantallas de hasta 480 px): menos margen a los costados y título más chico; los
  textos no cambian.
- Fuera de producción el mail no se manda: se escribe en el log de la API, con el link, para
  poder verificar cuentas a mano.

### Límite de intentos

- **Solo en producción**, por IP:

  | Rutas                                      | Límite                |
  | ------------------------------------------ | --------------------- |
  | Registro e inicio de sesión (cada una)     | 3 pedidos cada 10 s   |
  | Reenvío del mail de verificación           | 3 pedidos cada 60 s   |
  | El resto de `/api/auth/*` (incluye verify) | 100 pedidos cada 10 s |

  El inicio con Google (`POST sign-in/social`, LIS-17) cuenta como inicio de sesión: 3 pedidos
  cada 10 s. La vuelta de Google (`callback/google`) entra en "el resto".

- El pedido que supera el límite responde `429` hasta que pase la ventana; la cabecera
  `X-Retry-After` dice cuántos segundos faltan.
- La IP es la de la conexión que recibe la API; un `x-forwarded-for` que mande el cliente no
  cuenta.

### Errores

- Todo error de `/api/auth/*` tiene la misma forma que el resto de la API:
  `{ error: { code, message } }`, con un `code` estable en MAYÚSCULAS y un `message` en español
  (ver tabla de errores).
- Un error inesperado (5xx) responde `INTERNAL_SERVER_ERROR` sin detalles internos.
- Un error de Better Auth que no está en la tabla (por ejemplo, de un flujo que todavía no se
  especificó) conserva su status y su `code`, con el mensaje "No pudimos completar la
  operación".

### "Quién soy"

- `GET /api/users/me` devuelve los datos básicos del usuario de la sesión: id, nombre, email y
  foto.
- Siempre responde sobre el usuario de la cookie; no recibe parámetros, así que no hay forma de
  pedir los datos de otra persona.

### Permisos

No hay espacios ni roles en juego. Registro, inicio de sesión, verificación y reenvío son
públicos (en la verificación, la credencial es el token); "quién soy" necesita sesión. El inicio
con Google y su vuelta también son públicos (LIS-17): en la vuelta, la credencial es la
respuesta de Google atada a la cookie del flujo.

## Criterios de aceptación

Registro:

- [x] (LIS-16) Dado un email no registrado, cuando se registra con nombre, email y una
      contraseña válida, entonces responde `200` con `token: null` y el usuario (`id`, `name`,
      `email`, `emailVerified: false`, `image`, `createdAt`, `updatedAt`), **sin** cookie de
      sesión, y se manda un mail de verificación a ese email.
- [x] (LIS-16) Dado un registro recién hecho, cuando se pide `GET /api/users/me` sin cookie,
      entonces responde `401 UNAUTHORIZED` (el registro no inició sesión).
- [x] (LIS-16) Dado que se registra con `Ana@Example.COM`, cuando se lee el usuario, entonces su
      email es `ana@example.com`.
- [x] (LIS-16) Dado un email ya registrado, cuando alguien se registra con ese email (con las
      mismas o con otras mayúsculas) y otra contraseña, entonces responde `200` con la misma
      forma que un registro nuevo (`token: null`, usuario con `emailVerified: false`), sigue
      habiendo un solo usuario con ese email, la cuenta existente conserva su contraseña y no se
      manda ningún mail.
- [x] (LIS-16) Dada una contraseña de 7 caracteres, cuando se registra, entonces responde
      `400 PASSWORD_TOO_SHORT` y no se crea el usuario.
- [x] (LIS-16) Dada una contraseña de 129 caracteres, cuando se registra, entonces responde
      `400 PASSWORD_TOO_LONG` y no se crea el usuario.
- [x] (LIS-16) Dadas contraseñas válidas de exactamente 8 y de exactamente 128 caracteres,
      cuando se registra, entonces se acepta.
- [x] (LIS-16) Dadas las contraseñas `solamenteletras` y `12345678`, cuando se registra,
      entonces responde `400 PASSWORD_TOO_WEAK` y no se crea el usuario.
- [x] (LIS-16) Dada la contraseña `ñandú2024`, cuando se registra, entonces se acepta.
- [x] (LIS-16) Dada la contraseña `abc` (corta y sin número), cuando se registra, entonces
      responde `400 PASSWORD_TOO_SHORT`.
- [x] (LIS-16) Dado un email con formato inválido, cuando se registra, entonces responde
      `400 VALIDATION_ERROR`.
- [x] (LIS-16) Dado un pedido sin nombre, sin email o sin contraseña, cuando se registra,
      entonces responde `400 VALIDATION_ERROR`.
- [x] (LIS-16) Dado un nombre vacío o de solo espacios, cuando se registra, entonces responde
      `400 NAME_REQUIRED` y no se crea el usuario.
- [x] (LIS-16) Dado un nombre de 101 caracteres (después de recortar espacios), cuando se
      registra, entonces responde `400 NAME_TOO_LONG`.
- [x] (LIS-16) Dado el nombre `"  Ana  "`, cuando se registra, entonces el usuario queda con el
      nombre `Ana`.
- [x] (LIS-16) Dado que el proveedor de mails falla, cuando alguien se registra, entonces
      responde `200` igual y el usuario queda creado sin verificar.

Mail de verificación:

- [x] (LIS-16) Dado un registro nuevo, cuando se manda el mail, entonces va al email de la
      cuenta, desde `MAIL_FROM`, con el asunto "Confirmá tu email en Web Gastos".
- [x] (LIS-16) Dado el mail de verificación, entonces la versión HTML tiene todos sus textos de
      "Mail de verificación" con el nombre de la cuenta en el saludo, y la versión en texto plano
      tiene los suyos.
- [x] (LIS-16) Dado el mail de verificación, entonces el HTML tiene exactamente dos links al
      link `{WEB_ORIGIN}/verificar-email?token=<token>` (el botón "Confirmar email" y "Copiar
      URL") y no muestra la URL como texto visible; el texto plano sí trae la URL completa.
- [x] (LIS-16) Dado un usuario llamado `<b>Ana</b> & "Co"`, cuando se arma el mail, entonces la
      versión HTML muestra el nombre escapado (`&lt;b&gt;Ana&lt;/b&gt; &amp; &quot;Co&quot;`) y
      no contiene `<b>Ana</b>`.
- [x] (LIS-16) Dado el mail de verificación, entonces dice "El enlace vence en 1 hora." y ese
      valor coincide con el vencimiento del token.
- [x] (LIS-16) Dado un entorno que no es producción, cuando se manda un mail, entonces no sale
      por el proveedor y el log de la API muestra el destinatario y el link.

Verificación de email:

- [x] (LIS-16) Dado el token del mail de un registro, cuando se pide
      `GET /api/auth/verify-email?token=<token>`, entonces responde `200` con `status: true` y
      una cookie `better-auth.session_token` `HttpOnly`, y la cuenta queda con
      `emailVerified: true`.
- [x] (LIS-16) Dada la cookie que dejó la verificación, cuando se pide `GET /api/users/me`,
      entonces responde `200` con los datos de ese usuario.
- [x] (LIS-16) Dado un token de una cuenta ya verificada, cuando se pide la verificación,
      entonces responde `200` con `status: true` y no crea otra sesión.
- [x] (LIS-16) Dado un token de más de 1 hora, cuando se pide la verificación, entonces
      responde `401 TOKEN_EXPIRED` y la cuenta sigue sin verificar.
- [x] (LIS-16) Dado un token adulterado, cuando se pide la verificación, entonces responde
      `401 INVALID_TOKEN` y no verifica ninguna cuenta.
- [x] (LIS-16) Dado un pedido de verificación sin `token`, cuando la API responde, entonces
      responde `400 VALIDATION_ERROR`.

Reenvío:

- [x] (LIS-16) Dada una cuenta sin verificar, cuando se pide
      `POST /api/auth/send-verification-email` con su email, entonces responde `200` con
      `status: true` y se manda un mail nuevo con un token que verifica la cuenta.
- [x] (LIS-16) Dado un email sin cuenta o de una cuenta ya verificada, cuando se pide el
      reenvío, entonces responde exactamente lo mismo (`200`, `status: true`) y no se manda
      ningún mail.
- [x] (LIS-16) Dado un email con formato inválido, cuando se pide el reenvío, entonces responde
      `400 VALIDATION_ERROR`.

Inicio de sesión:

- [x] (LIS-16) Dado un usuario verificado, cuando inicia sesión con su email y contraseña,
      entonces responde `200` con el usuario y una cookie `better-auth.session_token`
      `HttpOnly`, y queda una sesión nueva guardada para ese usuario.
- [x] (LIS-16) Dado un usuario verificado como `ana@example.com`, cuando inicia sesión con
      `ANA@example.com`, entonces entra.
- [x] (LIS-16) Dado un usuario sin verificar, cuando inicia sesión con su email y contraseña
      correctos, entonces responde `403 EMAIL_NOT_VERIFIED`, sin cookie de sesión, y se le manda
      un mail de verificación nuevo.
- [x] (LIS-16) Dado un usuario sin verificar, cuando inicia sesión con una contraseña
      incorrecta, entonces responde `401 INVALID_EMAIL_OR_PASSWORD` y no se manda ningún mail.
- [x] (LIS-16) Dado un usuario registrado, cuando inicia sesión con una contraseña incorrecta,
      entonces responde `401 INVALID_EMAIL_OR_PASSWORD`, sin cookie de sesión.
- [x] (LIS-16) Dado un email no registrado, cuando inicia sesión, entonces responde
      exactamente el mismo status y cuerpo que con la contraseña incorrecta.
- [x] (LIS-16) Dado un email con formato inválido, cuando inicia sesión, entonces responde
      `400 INVALID_EMAIL`.
- [x] (LIS-16) Dada la cookie que dejó el inicio de sesión, cuando se pide `GET /api/users/me`,
      entonces responde `200` con los datos de ese usuario.

Inicio de sesión con Google: el pedido inicial:

- [x] (LIS-17) Dado Google configurado, cuando se pide `POST /api/auth/sign-in/social` con
      `provider: "google"`, entonces responde `200` con `redirect: true` y una `url` a
      `https://accounts.google.com/o/oauth2/v2/auth` que trae el `client_id` configurado,
      `redirect_uri` igual a `{BETTER_AUTH_URL}/api/auth/callback/google`, los permisos
      `openid`, `email` y `profile`, `prompt=select_account` y un `state`; deja la cookie del
      flujo `HttpOnly` y no crea usuario ni sesión.
- [x] (LIS-17) Dado un entorno que no es producción sin `GOOGLE_CLIENT_ID` o sin
      `GOOGLE_CLIENT_SECRET`, cuando se pide `POST sign-in/social` con `provider: "google"`,
      entonces responde `404 PROVIDER_NOT_FOUND`.
- [x] (LIS-17) Dado Google configurado, cuando se pide `POST sign-in/social` con
      `provider: "github"` o `provider: "no-existe"`, entonces responde `404 PROVIDER_NOT_FOUND`.
- [x] (LIS-17) Dado un pedido sin `provider` o con un `provider` que no es texto, cuando se pide
      `POST sign-in/social`, entonces responde `400 VALIDATION_ERROR`.
- [x] (LIS-17) Dado un pedido con `idToken`, cuando se pide `POST sign-in/social`, entonces
      responde `404 ID_TOKEN_NOT_SUPPORTED`, sin cookie de sesión.

Inicio de sesión con Google: cuenta nueva:

- [x] (LIS-17) Dado un email sin cuenta y Google con ese email verificado, cuando Google vuelve a
      `GET /api/auth/callback/google` con el `state` y la cookie del flujo, entonces responde un
      redirect `302` a `callbackURL` con una cookie `better-auth.session_token` `HttpOnly`;
      queda un usuario con el email en minúsculas, `emailVerified: true`, el nombre y la foto de
      Google, una forma de entrar Google con el id de Google y ninguna contraseña; no se manda
      ningún mail.
- [x] (LIS-17) Dada la cookie que dejó la vuelta de Google de una cuenta nueva, cuando se pide
      `GET /api/users/me`, entonces responde `200` con su `id`, `name`, `email` e `image` (la URL
      de la foto de Google).
- [x] (LIS-17) Dada una cuenta nueva y un inicio con `newUserCallbackURL`, cuando Google vuelve,
      entonces el redirect va a `newUserCallbackURL`.
- [x] (LIS-17) Dado un inicio sin `callbackURL`, cuando Google vuelve con éxito, entonces el
      redirect va a `{WEB_ORIGIN}/`.
- [x] (LIS-17) Dados los nombres de Google `"  Ana Pérez  "`, uno de 150 caracteres y ninguno
      (con el email `ana.perez@example.com`), cuando se crea la cuenta, entonces queda con el
      nombre `Ana Pérez`, con los primeros 100 caracteres y `ana.perez`, respectivamente.
- [x] (LIS-17) Dado un inicio con Google, cuando se lee la forma de entrar Google en la base,
      entonces el access token guardado no es el que mandó Google (queda cifrado).
- [x] (LIS-17) Dada una cuenta creada con Google, cuando se pide `POST sign-in/email` con ese
      email y cualquier contraseña, entonces responde `401 INVALID_EMAIL_OR_PASSWORD`.
- [x] (LIS-17) Dada una cuenta creada con Google, cuando alguien se registra con
      `POST sign-up/email` con ese email, entonces responde `200` con la misma forma que un
      registro nuevo, sigue habiendo un solo usuario con ese email, la cuenta sigue sin contraseña
      y no se manda ningún mail.

Inicio de sesión con Google: cuenta existente:

- [x] (LIS-17) Dada una cuenta con email y contraseña verificada como `ana@example.com`, cuando
      entra con Google con `Ana@Example.com` verificado, entonces el redirect va a `callbackURL`
      (no a `newUserCallbackURL`) con la cookie de sesión, sigue habiendo un solo usuario con ese
      email y con el mismo `id`, la cuenta queda con dos formas de entrar (contraseña y Google) y
      conserva su nombre y su foto.
- [x] (LIS-17) Dada una cuenta con contraseña a la que se le vinculó Google, cuando inicia sesión
      con su email y contraseña, entonces entra.
- [x] (LIS-17) Dada una cuenta con Google ya vinculado, cuando vuelve a entrar con Google,
      entonces entra con una sesión nueva y no se crea otro usuario ni otra forma de entrar.
- [x] (LIS-17) Dada una cuenta con email y contraseña **sin verificar**, cuando entra con Google
      con ese email verificado, entonces el redirect va a la página de error con
      `error=ACCOUNT_NOT_LINKED`, sin cookie de sesión, no se vincula Google y la cuenta sigue
      sin verificar y con su contraseña.
- [x] (LIS-17) Dada una cuenta verificada, cuando entra con Google con ese email **sin
      verificar** en Google, entonces el redirect va a la página de error con
      `error=ACCOUNT_NOT_LINKED`, sin cookie de sesión, y no se vincula Google.
- [x] (LIS-17) Dado un email sin cuenta y Google con ese email sin verificar, cuando Google
      vuelve, entonces el redirect va a la página de error con `error=EMAIL_NOT_VERIFIED`, sin
      cookie de sesión; queda el usuario sin verificar con Google vinculado y se le manda el mail
      de verificación, cuyo token verifica la cuenta e inicia sesión.

Inicio de sesión con Google: errores de la vuelta:

- [x] (LIS-17) Dado que la persona cancela en Google (vuelve con `error=access_denied`), cuando
      la API responde, entonces el redirect va a `errorCallbackURL` con
      `error=GOOGLE_SIGN_IN_CANCELLED`, sin cookie de sesión y sin crear usuario.
- [x] (LIS-17) Dada una vuelta de Google sin la cookie del flujo, cuando la API responde,
      entonces el redirect va a la página de error con `error=GOOGLE_SIGN_IN_FAILED` y no crea
      usuario ni sesión.
- [x] (LIS-17) Dada una vuelta sin `state` o con un `state` que la API no generó, cuando la API
      responde, entonces el redirect va a `{WEB_ORIGIN}/login?error=GOOGLE_SIGN_IN_FAILED`.
- [x] (LIS-17) Dada una vuelta de Google que ya se usó, cuando se repite con el mismo `state` y
      la misma cookie, entonces el redirect va a la página de error con
      `error=GOOGLE_SIGN_IN_FAILED` y no se crea otra sesión.
- [x] (LIS-17) Dado que Google rechaza el código de la vuelta (su endpoint de tokens responde
      error), cuando la API responde, entonces el redirect va a la página de error con
      `error=GOOGLE_SIGN_IN_FAILED`.
- [x] (LIS-17) Dado un error inesperado durante la vuelta (por ejemplo, falla la base de datos),
      cuando la API responde, entonces es un redirect a
      `{WEB_ORIGIN}/login?error=GOOGLE_SIGN_IN_FAILED`, no un JSON, y no expone el detalle del
      error.
- [x] (LIS-17) Dado un `errorCallbackURL` que ya trae parámetros (`{WEB_ORIGIN}/login?desde=x`),
      cuando la vuelta falla, entonces el redirect conserva `desde=x`, agrega `error` y no trae
      `error_description` ni ningún otro texto de Better Auth o de Google.

Contraseñas:

- [x] (LIS-16) Dado un usuario registrado con la contraseña `secreta-123`, cuando se lee la base,
      entonces ninguna columna de `user` ni de `account` guarda `secreta-123`, y la contraseña
      guardada es un hash que verifica contra `secreta-123`.
- [x] (LIS-16) Dadas las respuestas de registro, verificación, inicio de sesión,
      `GET /api/auth/get-session` y `GET /api/users/me`, cuando se revisa el cuerpo, entonces no
      incluyen la contraseña, su hash ni ningún campo `password`.

Errores y límite de intentos:

- [x] (LIS-16) Dado cualquier error de `/api/auth/*` de la tabla de errores, cuando la API
      responde, entonces el cuerpo tiene la forma `{ error: { code, message } }` con el `code`
      de la tabla y el mensaje en español.
- [x] (LIS-16) Dado un pedido de registro o de inicio de sesión con un `Origin` que no es
      `WEB_ORIGIN` ni la propia API, cuando la API responde, entonces responde
      `403 INVALID_ORIGIN` y no se crea usuario ni sesión.
- [x] (LIS-16) Dado un registro con un `callbackURL` de otro sitio, cuando la API responde,
      entonces responde `403 INVALID_CALLBACK_URL` y no se crea el usuario.

- [x] (LIS-16) Dado el entorno de producción, cuando desde la misma IP se hacen 4 intentos de
      inicio de sesión en menos de 10 segundos, entonces el cuarto responde
      `429 TOO_MANY_REQUESTS` con la cabecera `X-Retry-After`.
- [x] (LIS-16) Dado el entorno de producción, cuando desde la misma IP se piden 4 reenvíos en
      menos de 60 segundos, entonces el cuarto responde `429 TOO_MANY_REQUESTS`.
- [x] (LIS-16) Dado el entorno de producción, cuando se alcanza el límite desde una IP, entonces
      otra IP todavía puede iniciar sesión.
- [x] (LIS-16) Dado el entorno de producción y el límite alcanzado desde una IP, cuando esa misma
      conexión reintenta mandando otro `x-forwarded-for`, entonces sigue respondiendo `429`.
- [x] (LIS-16) Dado un entorno que no es producción, cuando se hacen más de 3 intentos en 10
      segundos, entonces no se limita.

- [x] (LIS-17) Dado un inicio con Google con un `callbackURL`, `errorCallbackURL` o
      `newUserCallbackURL` de otro sitio, cuando se pide `POST sign-in/social`, entonces responde
      `403` con `INVALID_CALLBACK_URL`, `INVALID_ERROR_CALLBACK_URL` o
      `INVALID_NEW_USER_CALLBACK_URL`, respectivamente, y no devuelve la dirección de Google.
- [x] (LIS-17) Dado el entorno de producción, cuando desde la misma IP se piden 4 inicios con
      Google en menos de 10 segundos, entonces el cuarto responde `429 TOO_MANY_REQUESTS`.

Los criterios de origen se verifican a mano contra la API levantada con `NODE_ENV=production`:
Better Auth no chequea el origen cuando el proceso corre con `NODE_ENV=test`, como pasa en
Vitest. Su configuración (`trustedOrigins`) y sus mensajes sí tienen tests. En LIS-17 se
verificaron así los tres `403` de las direcciones de vuelta, con su mensaje en español.

Configuración:

- [x] (LIS-16) Dado `NODE_ENV=production` sin `RESEND_API_KEY` o sin `MAIL_FROM`, cuando
      arranca la API, entonces no levanta y el error dice qué variable falta.
- [x] (LIS-16) Dado un entorno que no es producción sin esas variables, cuando arranca la API,
      entonces levanta y los mails van al log.
- [x] (LIS-17) Dado `NODE_ENV=production` sin `GOOGLE_CLIENT_ID` o sin `GOOGLE_CLIENT_SECRET`,
      cuando arranca la API, entonces no levanta y el error dice qué variable falta.
- [x] (LIS-17) Dado un entorno que no es producción sin esas variables, cuando arranca la API,
      entonces levanta y el inicio con Google responde `404 PROVIDER_NOT_FOUND`.

"Quién soy":

- [x] (LIS-16) Dada una request sin sesión (o con una cookie inválida o vencida), cuando se pide
      `GET /api/users/me`, entonces responde `401 UNAUTHORIZED`.
- [x] (LIS-16) Dada una sesión válida, cuando se pide `GET /api/users/me`, entonces responde
      `200` con exactamente `id`, `name`, `email` e `image` (`null` si no tiene).

Documentación:

- [x] (LIS-16) Dado `/docs/json`, entonces registro, inicio de sesión, verificación, reenvío y
      "quién soy" aparecen con tag, resumen en español, la respuesta exitosa y cada error de la
      tabla con la forma `{ error: { code, message } }`; "quién soy" con la cookie de sesión como
      seguridad.
- [x] (LIS-17) Dado `/docs/json`, entonces `POST /api/auth/sign-in/social` aparece con tag,
      resumen en español, una descripción del flujo y de la vinculación, la respuesta exitosa y
      cada error de la tabla; y `GET /api/auth/callback/google` aparece con tag, resumen, la
      respuesta `302` y los `code` de "Errores de la vuelta de Google".

## API

| Método | Ruta                                | Rol mínimo          | Request                                                                        | Respuesta exitosa                                                                                                                    |
| ------ | ----------------------------------- | ------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| POST   | `/api/auth/sign-up/email`           | Público             | `{ name, email, password }`                                                    | `200` `{ token: null, user: { id, name, email, emailVerified, image, createdAt, updatedAt } }`, sin cookie                           |
| GET    | `/api/auth/verify-email`            | Público (token)     | Query `token`                                                                  | `200` `{ status: true, user: null }` + cookie de sesión (si la cuenta no estaba verificada)                                          |
| POST   | `/api/auth/send-verification-email` | Público             | `{ email }`                                                                    | `200` `{ status: true }`                                                                                                             |
| POST   | `/api/auth/sign-in/email`           | Público             | `{ email, password }`                                                          | `200` `{ redirect: false, token, user: { id, name, email, emailVerified, image, createdAt, updatedAt } }` + cookie                   |
| GET    | `/api/auth/get-session`             | Público (ya existe) | Cookie de sesión                                                               | `200` `{ session, user }`, o `200` `null` sin sesión. Sin cambios en esta HU.                                                        |
| GET    | `/api/users/me`                     | Usuario con sesión  | Cookie de sesión                                                               | `200` `{ id, name, email, image }` (`image` puede ser `null`)                                                                        |
| POST   | `/api/auth/sign-in/social`          | Público             | `{ provider: "google", callbackURL?, errorCallbackURL?, newUserCallbackURL? }` | (LIS-17) `200` `{ url, redirect: true }` + cookie del flujo. `url` es la dirección de Google a la que la web lleva al navegador      |
| GET    | `/api/auth/callback/google`         | Público (Google)    | Query `code`, `state` (o `error`) + cookie del flujo                           | (LIS-17) `302` a `callbackURL` (o `newUserCallbackURL`) + cookie de sesión. En error, `302` a la página de error con `?error=<CODE>` |

- En el registro con un email ya registrado, `user` es un usuario con la misma forma pero que no
  existe (su `id` no corresponde a ninguna cuenta).
- `token` en el inicio de sesión es el identificador de la sesión que Better Auth devuelve además
  de la cookie; la web no lo usa.
- Registro e inicio de sesión aceptan además `rememberMe` (booleano, por defecto `true`); su
  comportamiento lo define LIS-18.
- Registro, inicio de sesión y reenvío aceptan `callbackURL`, pero **no se usa**: el link del mail
  es siempre el de la web. Si se manda, tiene que ser de un origen confiable (si no, `403`).
- `verify-email` se llama sin `callbackURL`: con `callbackURL`, Better Auth redirige en vez de
  responder JSON, y ese modo no es parte de este contrato.
- (LIS-17) `sign-in/social` también deja la cabecera `Location` con la misma `url`, pero como
  responde `200` el navegador no la sigue sola: la web navega a `url`. A `callback/google` no lo
  llama la web: lo llama el navegador cuando vuelve de Google.
- (LIS-17) `callbackURL`, `errorCallbackURL` y `newUserCallbackURL` se explican en "Vuelta a la
  web". Por defecto: éxito a `{WEB_ORIGIN}/`, error a `{WEB_ORIGIN}/login`, cuenta nueva igual
  que el éxito.

### Errores

Mensajes tal cual los recibe el cliente.

| Endpoint                              | Status | Code                                  | Mensaje                                                            | Cuándo                                                                                                                                                                                                      |
| ------------------------------------- | ------ | ------------------------------------- | ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST sign-up/email`                  | 400    | `VALIDATION_ERROR`                    | Los datos enviados no son válidos                                  | Falta nombre, email o contraseña, tienen otro tipo, o el email tiene formato inválido.                                                                                                                      |
| `POST sign-up/email`                  | 400    | `NAME_REQUIRED`                       | Ingresá tu nombre                                                  | El nombre queda vacío después de recortar espacios.                                                                                                                                                         |
| `POST sign-up/email`                  | 400    | `NAME_TOO_LONG`                       | El nombre puede tener hasta 100 caracteres                         | El nombre tiene más de 100 caracteres después de recortar espacios.                                                                                                                                         |
| `POST sign-up/email`                  | 400    | `PASSWORD_TOO_SHORT`                  | La contraseña tiene que tener al menos 8 caracteres                | Contraseña de menos de 8 caracteres.                                                                                                                                                                        |
| `POST sign-up/email`, `sign-in/email` | 400    | `PASSWORD_TOO_LONG`                   | La contraseña puede tener hasta 128 caracteres                     | Contraseña de más de 128 caracteres (en el login no revela si la cuenta existe).                                                                                                                            |
| `POST sign-up/email`                  | 400    | `PASSWORD_TOO_WEAK`                   | La contraseña tiene que tener al menos una letra y un número       | Contraseña sin letras o sin números.                                                                                                                                                                        |
| `POST sign-up/email`                  | 422    | `FAILED_TO_CREATE_USER`               | No pudimos crear la cuenta. Probá de nuevo                         | Falla al guardar el usuario (por ejemplo, dos registros simultáneos con el mismo email).                                                                                                                    |
| `GET verify-email`                    | 400    | `VALIDATION_ERROR`                    | Los datos enviados no son válidos                                  | Falta `token`.                                                                                                                                                                                              |
| `GET verify-email`                    | 401    | `INVALID_TOKEN`                       | El enlace no es válido. Pedí uno nuevo                             | El token está adulterado o no es de verificación.                                                                                                                                                           |
| `GET verify-email`                    | 401    | `TOKEN_EXPIRED`                       | El enlace venció. Pedí uno nuevo                                   | Pasó más de 1 hora desde que se creó el token.                                                                                                                                                              |
| `GET verify-email`                    | 401    | `USER_NOT_FOUND`                      | El enlace no es válido. Pedí uno nuevo                             | La cuenta del token ya no existe.                                                                                                                                                                           |
| `POST send-verification-email`        | 400    | `VALIDATION_ERROR`                    | Los datos enviados no son válidos                                  | Falta el email o tiene formato inválido.                                                                                                                                                                    |
| `POST send-verification-email`        | 400    | `EMAIL_ALREADY_VERIFIED`              | Tu email ya está confirmado                                        | Con sesión: el email de la sesión ya está verificado.                                                                                                                                                       |
| `POST send-verification-email`        | 400    | `EMAIL_MISMATCH`                      | El email no coincide con el de tu sesión                           | Con sesión: el email pedido no es el de la sesión.                                                                                                                                                          |
| `POST sign-in/email`                  | 400    | `VALIDATION_ERROR`                    | Los datos enviados no son válidos                                  | Falta email o contraseña, o tienen otro tipo.                                                                                                                                                               |
| `POST sign-in/email`                  | 400    | `INVALID_EMAIL`                       | El email no es válido                                              | El email tiene formato inválido.                                                                                                                                                                            |
| `POST sign-in/email`                  | 401    | `INVALID_EMAIL_OR_PASSWORD`           | El email o la contraseña no son correctos                          | El email no está registrado, no tiene contraseña o la contraseña no coincide.                                                                                                                               |
| `POST sign-in/email`                  | 403    | `EMAIL_NOT_VERIFIED`                  | Tenés que confirmar tu email. Te mandamos un enlace nuevo          | Email y contraseña correctos, cuenta sin verificar. Se manda un mail nuevo.                                                                                                                                 |
| Los `POST` de esta tabla              | 403    | `INVALID_ORIGIN`                      | La solicitud no viene de un origen permitido                       | El pedido trae un `Origin` (o `Referer`) que no es `WEB_ORIGIN` ni la propia API. En `sign-up/email` y `sign-in/email`, siempre; en el resto, solo si el pedido trae cookies (ver nota debajo de la tabla). |
| Los `POST` de esta tabla              | 403    | `MISSING_OR_NULL_ORIGIN`              | La solicitud no viene de un origen permitido                       | El pedido trae cookies y no trae `Origin` ni `Referer`.                                                                                                                                                     |
| `POST sign-up/email`, `sign-in/email` | 403    | `CROSS_SITE_NAVIGATION_LOGIN_BLOCKED` | La solicitud no viene de un origen permitido                       | Un formulario de otro sitio intenta registrar o loguear (protección contra CSRF).                                                                                                                           |
| Los `POST` de esta tabla              | 403    | `INVALID_CALLBACK_URL`                | La solicitud no viene de un origen permitido                       | `callbackURL` de un origen que no es `WEB_ORIGIN` ni la propia API.                                                                                                                                         |
| `POST sign-in/social`                 | 400    | `VALIDATION_ERROR`                    | Los datos enviados no son válidos                                  | (LIS-17) Falta `provider` o algún campo tiene otro tipo.                                                                                                                                                    |
| `POST sign-in/social`                 | 403    | `INVALID_ERROR_CALLBACK_URL`          | La solicitud no viene de un origen permitido                       | (LIS-17) `errorCallbackURL` de un origen que no es `WEB_ORIGIN` ni la propia API.                                                                                                                           |
| `POST sign-in/social`                 | 403    | `INVALID_NEW_USER_CALLBACK_URL`       | La solicitud no viene de un origen permitido                       | (LIS-17) `newUserCallbackURL` de un origen que no es `WEB_ORIGIN` ni la propia API.                                                                                                                         |
| `POST sign-in/social`                 | 404    | `PROVIDER_NOT_FOUND`                  | El inicio de sesión con ese proveedor no está disponible           | (LIS-17) El proveedor no es Google (cualquier otro texto), o Google no está configurado.                                                                                                                    |
| `POST sign-in/social`                 | 404    | `ID_TOKEN_NOT_SUPPORTED`              | Esta forma de iniciar sesión no está disponible                    | (LIS-17) El pedido trae `idToken`.                                                                                                                                                                          |
| Todos los de `/api/auth/*`            | 429    | `TOO_MANY_REQUESTS`                   | Hiciste demasiados intentos. Esperá unos segundos y probá de nuevo | Solo en producción: se superó el límite de intentos por IP.                                                                                                                                                 |
| Todos los de `/api/auth/*`            | 500    | `INTERNAL_SERVER_ERROR`               | Ocurrió un error inesperado                                        | Error inesperado.                                                                                                                                                                                           |
| `GET /api/users/me`                   | 401    | `UNAUTHORIZED`                        | Tenés que iniciar sesión                                           | No hay cookie de sesión, o la sesión no existe o venció.                                                                                                                                                    |

Chequeo del origen: el registro y el inicio de sesión con email lo hacen **siempre**. `sign-in/social` y `send-verification-email` lo hacen **solo si el pedido trae cookies**, que es cuando hay una sesión en juego. Sin cookies no hay nada que proteger: las direcciones de vuelta de Google se validan siempre y la vuelta solo vale con la cookie del flujo del mismo navegador, y el reenvío responde igual exista o no la cuenta (LIS-17).

Las rutas de auth de la tabla son relativas a `/api/auth/`. `INVALID_EMAIL_OR_PASSWORD`,
`INVALID_TOKEN`, `TOKEN_EXPIRED` y `USER_NOT_FOUND` son 401 con un `code` distinto de
`UNAUTHORIZED`: la web no los toma como sesión vencida (ver "Sesión vencida" en
[`base-del-front.md`](base-del-front.md)).

### Errores de la vuelta de Google (LIS-17)

`GET callback/google` no responde JSON: siempre redirige (`302`). En error, el `code` viaja como
`?error=<CODE>` en la dirección de la página de error (`errorCallbackURL`, o `{WEB_ORIGIN}/login`).
La dirección no trae mensajes: el mensaje de la tabla lo muestra la web (LIS-22) según el `code`.

| Code                       | Mensaje que muestra la web                                                  | Cuándo                                                                                                                                                     |
| -------------------------- | --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GOOGLE_SIGN_IN_CANCELLED` | Cancelaste el inicio de sesión con Google                                   | La persona canceló en Google o no dio permiso.                                                                                                             |
| `ACCOUNT_NOT_LINKED`       | Ya tenés una cuenta con este email. Iniciá sesión con tu email y contraseña | Hay una cuenta con ese email sin Google vinculado y no se cumplen las condiciones para vincularla (cuenta sin verificar, o email sin verificar en Google). |
| `EMAIL_NOT_VERIFIED`       | Tenés que confirmar tu email. Te mandamos un enlace nuevo                   | Google informa el email sin verificar y la cuenta no está verificada. Se manda el mail de verificación.                                                    |
| `GOOGLE_SIGN_IN_FAILED`    | No pudimos iniciar sesión con Google. Probá de nuevo                        | Cualquier otra falla: falta la cookie del flujo, `state` inválido, vencido o repetido, Google rechaza el código, límite de intentos o error inesperado.    |

## Configuración

Variables de entorno nuevas de la API:

| Variable         | Obligatoria        | Ejemplo                                | Para qué                                                                        |
| ---------------- | ------------------ | -------------------------------------- | ------------------------------------------------------------------------------- |
| `RESEND_API_KEY` | Solo en producción | `re_123abc...`                         | Clave de Resend, el proveedor que manda los mails en producción.                |
| `MAIL_FROM`      | Solo en producción | `Web Gastos <no-reply@tu-dominio.com>` | Remitente de los mails. Fuera de producción, `Web Gastos <no-reply@localhost>`. |

El link del mail se arma con `WEB_ORIGIN`, que ya existe: en producción la web y la API comparten
dominio ([ADR 0014](../docs/adr/0014-api-en-el-mismo-origen.md)).

Google (LIS-17). Las variables ya existían; esta HU fija su contrato:

| Variable               | Obligatoria        | Ejemplo                                     | Para qué                                                                                   |
| ---------------------- | ------------------ | ------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `GOOGLE_CLIENT_ID`     | Solo en producción | `1234567890-abc.apps.googleusercontent.com` | Id del cliente OAuth "Aplicación web" de Google Cloud. Sin él, Google queda deshabilitado. |
| `GOOGLE_CLIENT_SECRET` | Solo en producción | `GOCSPX-...`                                | Secreto de ese cliente. Sin él, Google queda deshabilitado.                                |

- Fuera de producción, si falta alguna de las dos, la API levanta igual y el inicio con Google
  responde `404 PROVIDER_NOT_FOUND`.
- En el cliente de Google Cloud, la **URI de redirección autorizada** tiene que ser exactamente
  `{BETTER_AUTH_URL}/api/auth/callback/google`:
  - Producción: el dominio de la web (`https://<dominio-de-la-web>/api/auth/callback/google`),
    porque la API vive en ese mismo dominio ([ADR 0014](../docs/adr/0014-api-en-el-mismo-origen.md)).
  - Desarrollo: `http://localhost:3000/api/auth/callback/google` (el `BETTER_AUTH_URL` local).
    Las cookies no distinguen puertos, así que la cookie del flujo que deja la web en
    `localhost:5173` llega a la vuelta en `localhost:3000`, y la cookie de sesión que deja la
    vuelta vale en la web.
- Cómo crear las credenciales y probarlo en local queda documentado junto a las demás variables
  y en la guía para probar la API: cada dev crea su propio cliente OAuth de desarrollo con la URI
  `http://localhost:3000/api/auth/callback/google`.

## Modelo de datos

Sin cambios: las tablas ya existen desde la migración inicial y las maneja Better Auth (columnas
camelCase, no se tocan a mano).

| Tabla          | Qué guarda                                                                                                         |
| -------------- | ------------------------------------------------------------------------------------------------------------------ |
| `user`         | `id`, `name`, `email` (único, en minúsculas), `emailVerified` (falso hasta verificar), `image` (opcional), fechas. |
| `account`      | Una fila por forma de entrar. Email y contraseña: `providerId = "credential"` y `password` con el **hash**.        |
| `session`      | Una fila por sesión: `token` (único), `expiresAt`, `ipAddress`, `userAgent`, `userId` (se borra con el usuario).   |
| `verification` | LIS-16 no la usa: el token de verificación de email es firmado y no se guarda. LIS-17 sí (ver abajo).              |

La tabla `user` no tiene columna de contraseña.

LIS-17, sin cambios de esquema:

- `account` con Google: `providerId = "google"`, `accountId` = el id de la persona en Google
  (`sub`), `password` vacío. Un mismo usuario puede tener una fila `credential` y una `google`.
  Se guardan los tokens que devuelve Google (`accessToken` cifrado con el secreto de la API;
  `idToken` tal cual, porque no es una credencial para llamar a Google). No se pide
  `refreshToken`: no se usa Google más allá de identificar a la persona.
- `verification`: una fila por cada inicio con Google, con el `state` del flujo y su vencimiento
  (10 minutos). Se borra cuando Google vuelve; la de un flujo abandonado queda hasta que se limpie
  (fuera de alcance).
- `user.image`: la URL de la foto de Google en las cuentas creadas con Google.

## Fuera de alcance

- Otros proveedores (Apple, Microsoft, etc.).
- Vincular o desvincular Google desde el perfil, con sesión y con un email distinto del de la
  cuenta (candidata: LIS-20).
- Crear una contraseña para una cuenta que solo tiene Google (candidata: LIS-19, con la
  recuperación de contraseña).
- Iniciar sesión con un token de Google obtenido por la app (`idToken`): queda para la app mobile.
- Actualizar el nombre o la foto con los de Google en cada ingreso.
- Limpiar las filas de `verification` de inicios con Google abandonados.
- Cierre de sesión, duración, renovación y "recordarme" (LIS-18).
- Recuperación de contraseña (LIS-19): tiene que aplicar la misma regla de contraseña.
- Perfil: editar nombre, email, foto o contraseña (LIS-20). La foto (`image`) que Better Auth
  acepta al registrarse no se valida en esta HU.
- Pantallas de registro, inicio de sesión y `/verificar-email` de la web (LIS-22), incluidos el
  botón "Continuar con Google" y los mensajes de "Errores de la vuelta de Google".
- Aviso por mail a la persona dueña de un email cuando alguien intenta registrarlo otra vez
  (candidata: LIS-19, junto con la recuperación de contraseña).
- Invalidar los tokens de verificación anteriores al mandar uno nuevo.
- Configurar `trustProxy` en el despliegue ([`base-del-back.md`](base-del-back.md)). Detrás del
  rewrite de `/api/*` ([ADR 0014](../docs/adr/0014-api-en-el-mismo-origen.md)), sin eso la IP de
  la conexión es la del proxy y el límite de intentos queda compartido entre todas las personas.
- Chequeo de contraseñas filtradas.
- Límite de intentos por cuenta (solo hay por IP) y bloqueo de cuentas.

## Dudas abiertas

Ninguna.

## Decisiones

- LIS-16: el link del mail va a la web (`{WEB_ORIGIN}/verificar-email?token=…`), como el diseño; esa página llama a `verify-email` sin `callbackURL` y recibe JSON con la forma de error de la API. Así los escáneres de links de los clientes de mail (que no ejecutan JavaScript) no consumen la verificación ni se llevan la sesión.
- LIS-16: el asunto del mail es "Confirmá tu email en Web Gastos": repite el título y dice de dónde viene.
- LIS-16: no se avisa por mail cuando alguien intenta registrar un email que ya tiene cuenta: no hay diseño para ese mail y su llamado a la acción natural (recuperar la contraseña) llega con LIS-19, que queda como candidata.
- LIS-16: la línea divisoria del mail usa `#DBDBDB` en lugar de `#11111126` (15 % de `#111111`): es el mismo color sobre el fondo blanco, y muchos clientes de mail no aceptan colores hex de 8 dígitos.
- LIS-16: se implementa en dos PRs en orden. Primero el envío de mails, que no cambia el comportamiento de la API e incluye esta spec (spec primero); después auth, que marca los criterios.
- LIS-16: verificar el email es obligatorio para entrar. Los mails los manda Resend en
  producción y fuera de producción van al log; el envío queda detrás de una interfaz para poder
  cambiar de proveedor (ADR 0018, "Envío de mails con Resend").
- LIS-16: el registro no inicia sesión; la sesión se crea al verificar el email. Así Better Auth
  responde igual ante un email repetido y no revela qué emails tienen cuenta (la unicidad la
  garantiza la base).
- LIS-16: al iniciar sesión sin verificar se reenvía el mail solo, además del endpoint de
  reenvío, para que nadie quede trabado sin link; como exige la contraseña correcta, no sirve
  para mandar mails a cuentas ajenas.
- LIS-16: en el HTML del mail la URL no se muestra. Va un link "Copiar URL" que se copia desde
  el menú del enlace, porque los clientes de mail no ejecutan JavaScript (decisión del diseño).
  El texto plano sí trae la URL completa.
- LIS-16: el link vence en 1 hora (el valor por defecto de Better Auth, el que muestra el
  diseño).
- LIS-16: contraseña de 8 a 128 caracteres con al menos una letra y un número, sin mayúsculas ni
  símbolos obligatorios: una regla mínima que se entiende sin leer un instructivo.
- LIS-16: nombre obligatorio, recortado, de 1 a 100 caracteres, porque es lo que van a ver los
  otros miembros de un espacio.
- LIS-16: "quién soy" es `GET /api/users/me`: responde 401 `UNAUTHORIZED` sin sesión (lo que la
  web ya trata como sesión vencida) y es donde va a vivir el perfil de LIS-20.
- LIS-16: los errores de `/api/auth/*` salen con la forma de la API y en español, conservando
  el status y el `code` de Better Auth, para que la web los distinga sin una tabla de
  equivalencias.
- LIS-16: límite de intentos de Better Auth, solo en producción y con la IP real de la conexión;
  los endpoints de verificación no necesitan regla propia (el reenvío ya tiene la suya de 3 cada
  60 s y el token de verificación no se puede adivinar).
- LIS-16: el email no se recorta en el back, solo se pasa a minúsculas; el front recorta.
- LIS-16: los límites de la tabla son los que trae Better Auth por defecto, así que alcanza con
  prenderlo en producción, sin reglas propias.
- LIS-17: verificar el email sigue siendo obligatorio con Google. Google casi siempre informa el
  email verificado, y en ese caso la cuenta nueva queda verificada y con sesión sin mandar mail;
  si no, se trata como un registro sin verificar.
- LIS-17: la vinculación automática pide los dos emails verificados (el de la cuenta y el de
  Google). No se marca a Google como proveedor "de confianza": eso vincularía aunque Google
  informe el email sin verificar.
- LIS-17: el nombre de Google cumple la misma regla de largo que el registro (recortado, hasta
  100), y si falta se usa la parte del email anterior a la `@`, porque el nombre es lo que ven
  los otros miembros de un espacio.
- LIS-17: Google muestra siempre el selector de cuenta, para poder cambiar de cuenta en una
  computadora compartida.
- LIS-17: solo se acepta el flujo con redirect; el inicio con un token de Google que manda el
  cliente (`idToken`) queda deshabilitado hasta que lo necesite la app mobile.
- LIS-17: el access token de Google se guarda cifrado; no se pide refresh token porque Google
  solo se usa para identificar a la persona.
- LIS-17: una cuenta con email y contraseña sin verificar no se vincula con Google (vuelve con
  `ACCOUNT_NOT_LINKED`): vincularla le daría la cuenta de la dueña real a quien la creó con su
  email, y borrar esa contraseña pedía código propio para un caso raro.
- LIS-17: al vincular, el nombre y la foto de la cuenta existente no se tocan, para no pisar lo
  que la persona eligió (ni lo que edite en LIS-20).
- LIS-17: la web puede mandar `callbackURL`, `errorCallbackURL` y `newUserCallbackURL` (validadas
  contra `WEB_ORIGIN`) y, si no, se vuelve a `{WEB_ORIGIN}/` y `{WEB_ORIGIN}/login`: así LIS-22
  puede volver a la pantalla donde estaba la persona sin que sea obligatorio.
- LIS-17: la vuelta de Google informa uno de cuatro `code` propios en `?error=` y sin
  `error_description`: la web maneja una lista cerrada que no cambia con cada versión de Better
  Auth, y la URL no lleva textos que alguien pueda falsificar.
- LIS-17: `GET /api/auth/callback/google` tiene su propia entrada en `/docs` con la respuesta
  `302` (el chequeo de la documentación acepta 3xx como respuesta exitosa), porque es el endpoint
  que fija el contrato del redirect, aunque no se pueda probar con "Try it out".
- LIS-17: `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET` son obligatorias en producción, como las del
  mail: un despliegue sin ellas no levanta, en vez de mostrar un botón que responde 404.
- LIS-17: para probar en local, cada dev crea su propio cliente OAuth de desarrollo con la URI
  `http://localhost:3000/api/auth/callback/google` (el README explica los pasos): no hay que
  repartir un secreto ni cambiar la configuración local de LIS-16.
- LIS-17: el chequeo del origen queda como lo hace Better Auth: siempre en el registro y el inicio de sesión con email, y solo con cookies en `sign-in/social` y el reenvío. Sin cookies no hay sesión en juego y las direcciones de vuelta se validan igual. Así Bruno y la futura app mobile no tienen que mandar `Origin`.
