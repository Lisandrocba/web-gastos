# Base del back

> Estado: implementada
> HUs: LIS-11 (cabeceras de seguridad, identificador de request, base de test y reset de la base local)

## Objetivo

Comportamientos transversales de la API y del entorno de desarrollo que no pertenecen a ninguna
funcionalidad de negocio: cómo se protegen las respuestas HTTP, cómo se rastrea una request en
los logs, contra qué base corren los tests y cómo se vuelve a empezar con una base local limpia.
Lo usan todas las funcionalidades; ninguna lo tiene que reimplementar.

## Reglas de negocio

### Cabeceras de seguridad

- **Toda** respuesta de la API, exitosa o de error (incluidas las de `/api/auth/*`, las `404` de
  rutas inexistentes y las respuestas a preflight de CORS), lleva estas cabeceras:

  | Cabecera                            | Valor                                                                         |
  | ----------------------------------- | ----------------------------------------------------------------------------- |
  | `x-content-type-options`            | `nosniff`                                                                     |
  | `x-frame-options`                   | `SAMEORIGIN`                                                                  |
  | `strict-transport-security`         | `max-age=31536000; includeSubDomains`                                         |
  | `referrer-policy`                   | `no-referrer`                                                                 |
  | `content-security-policy`           | Incluye `default-src 'self'`, `frame-ancestors 'self'` y `object-src 'none'`  |
  | `cross-origin-opener-policy`        | `same-origin`                                                                 |
  | `cross-origin-resource-policy`      | `same-origin`                                                                 |
  | `origin-agent-cluster`              | `?1`                                                                          |
  | `x-dns-prefetch-control`            | `off`                                                                         |
  | `x-download-options`                | `noopen`                                                                      |
  | `x-permitted-cross-domain-policies` | `none`                                                                        |
  | `x-xss-protection`                  | `0` (el filtro viejo de los navegadores causa más problemas de los que evita) |

- Ninguna respuesta lleva `x-powered-by`.
- Las cabeceras no cambian el CORS: el front (`WEB_ORIGIN`) sigue pudiendo llamar a la API con
  cookies.
- Fuera de producción, la documentación en `/docs` sigue cargando y funcionando en el navegador
  (incluido "Try it out") con estas cabeceras puestas.

### Identificador de request

- Cada request recibe un identificador único (UUID) generado por la API.
- Toda respuesta, exitosa o de error, lo devuelve en la cabecera `x-request-id`.
- Si el cliente manda su propio `x-request-id`, se ignora: el identificador lo genera siempre la
  API, para que nadie pueda falsear o mezclar entradas de los logs.
- Las líneas de log de esa request llevan el mismo identificador, así un error reportado desde el
  front se encuentra en los logs.
- La descripción general de `/docs` avisa que cada respuesta trae `x-request-id` y que conviene
  incluirlo al reportar un error.

### Base de test

- Los tests de integración contra Postgres usan una base aparte, `web_gastos_test`, nunca la de
  desarrollo (`web_gastos`).
- La URL sale de `DATABASE_URL_TEST`; si no está definida, se usa la base `web_gastos_test` local
  de Docker.
- Si `DATABASE_URL_TEST` apunta a una base cuyo nombre no termina en `_test`, los tests de
  integración se niegan a correr y explican por qué.
- Si la base de test no está levantada, fallan con un mensaje que dice qué comandos correr.
- Los tests de rutas y de services no se conectan a ninguna base: usan dobles.
- `yarn docker:migrate` migra las dos bases; en CI la base de test se crea y se migra sola.

### Reset de la base local

- `yarn docker:reset` baja todos los contenedores y **borra las dos bases locales**
  (`web_gastos` y `web_gastos_test`), con todos sus datos.
- Después del reset, `yarn db:up` y `yarn docker:migrate` dejan las dos bases vacías y con todas
  las migraciones aplicadas.
- El comando y los pasos posteriores están documentados en el README y en el `CLAUDE.md`.

### Permisos

No aplica: nada de esto depende del usuario ni de su rol en un espacio.

## Criterios de aceptación

Cabeceras de seguridad:

- [x] (LIS-11) Dada una request a `GET /api/health`, cuando la API responde, entonces la respuesta
      incluye todas las cabeceras de la tabla de cabeceras de seguridad con sus valores.
- [x] (LIS-11) Dada una request a una ruta inexistente, cuando la API responde 404 con
      `ROUTE_NOT_FOUND`, entonces la respuesta incluye las cabeceras de seguridad.
- [x] (LIS-11) Dado un body inválido, cuando la API responde `400 VALIDATION_ERROR`, entonces la
      respuesta incluye las cabeceras de seguridad.
- [x] (LIS-11) Dada una request sin sesión a una ruta protegida, cuando la API responde 401 con
      `UNAUTHORIZED`, entonces la respuesta incluye las cabeceras de seguridad.
- [x] (LIS-11) Dada una request a `GET /api/auth/get-session`, cuando responde Better Auth,
      entonces la respuesta incluye las cabeceras de seguridad.
- [x] (LIS-11) Dada cualquier respuesta de la API, entonces no incluye `x-powered-by`.
- [x] (LIS-11) Dado un preflight `OPTIONS` desde `WEB_ORIGIN`, cuando la API responde, entonces
      sigue devolviendo `access-control-allow-origin` con ese origen y
      `access-control-allow-credentials: true`, además de las cabeceras de seguridad.
- [x] (LIS-11) Dado un entorno que no es producción, cuando se pide `GET /docs`, entonces responde
      `200` con HTML; y abierta en el navegador, la página carga sin errores de CSP en la consola
      y "Try it out" funciona _(esto último, verificación manual)_.

Identificador de request:

- [x] (LIS-11) Dada cualquier request, cuando la API responde (con éxito o con error), entonces la
      respuesta incluye `x-request-id` con un UUID.
- [x] (LIS-11) Dadas dos requests seguidas, cuando la API responde, entonces cada una tiene un
      `x-request-id` distinto.
- [x] (LIS-11) Dada una request que trae `x-request-id: abc`, cuando la API responde, entonces el
      `x-request-id` de la respuesta es un UUID generado por la API y no `abc`.

Base de test _(ya se cumplen desde LIS-8; esta HU solo los verifica)_:

- [x] (LIS-11) Dado que `DATABASE_URL_TEST` no está definida, cuando corren los tests de
      integración, entonces usan `web_gastos_test` local.
- [x] (LIS-11) Dado `DATABASE_URL_TEST` apuntando a una base que no termina en `_test` (por
      ejemplo `web_gastos`), cuando corren los tests de integración, entonces se niegan a correr
      con un error que explica el motivo.
- [x] (LIS-11) Dada la base de test caída, cuando corren los tests de integración, entonces fallan
      con un mensaje que indica correr `yarn db:up` y `yarn docker:migrate`.
- [x] (LIS-11) Dado un PR, cuando corre CI, entonces los tests de integración corren contra una
      base `web_gastos_test` propia del job, migrada antes de los tests.

Reset de la base local _(verificación manual)_:

- [x] (LIS-11) Dado el entorno local con datos, cuando se corre `yarn docker:reset`, entonces se
      borran `web_gastos` y `web_gastos_test`.
- [x] (LIS-11) Dado el README y el `CLAUDE.md`, cuando se busca cómo resetear la base local,
      entonces está documentado `yarn docker:reset`, que borra las dos bases, y que después hay que
      correr `yarn db:up` y `yarn docker:migrate`.

## API

Sin endpoints nuevos. Cambia la forma de **todas** las respuestas existentes (`/api/health`,
`/api/auth/*`, errores, `/docs`): suman las cabeceras de seguridad y `x-request-id`. El cuerpo de
las respuestas no cambia.

| Método | Ruta | Rol mínimo | Request | Respuesta exitosa |
| ------ | ---- | ---------- | ------- | ----------------- |

### Errores

Sin errores nuevos. Los existentes (400 `VALIDATION_ERROR`, 401 `UNAUTHORIZED`, 404
`ROUTE_NOT_FOUND` y 500 `INTERNAL_SERVER_ERROR`) suman las cabeceras.

| Endpoint | Status | Code | Cuándo |
| -------- | ------ | ---- | ------ |

## Modelo de datos

Sin cambios.

## Fuera de alcance

- Tablas y endpoints de negocio.
- Límite de requests (rate limit). El de login y registro lo trae Better Auth y se revisa en
  LIS-16.
- Compresión de respuestas: las respuestas son JSON chicos y, en producción, la resuelve el
  proxy.
- Configuración de proxy de producción (`trustProxy`, HTTPS): se define con el despliegue.
- Documentar las cabeceras de respuesta en cada endpoint de `/docs`.

## Dudas abiertas

Ninguna.

## Decisiones

- LIS-11: los criterios de base de test y de reset ya los cumple lo hecho en LIS-8 (ver
  [ADR 0009](../docs/adr/0009-base-de-test-para-integracion.md)); esta HU los deja escritos como
  contrato y solo completa la documentación del reset.
- LIS-11: el reset sigue siendo un solo comando que borra (`yarn docker:reset`); no se agrega un
  comando que además vuelva a levantar y migrar, porque son dos pasos que ya existen
  (`yarn db:up`, `yarn docker:migrate`) y conviene que borrar todo sea un acto explícito.
- LIS-11: además de las cabeceras de seguridad, la única utilidad HTTP que se suma es
  `x-request-id`: un UUID que genera la API en cada request, ignorando el que mande el cliente.
  Límite de requests y compresión quedan fuera de alcance.
- LIS-11: las cabeceras de seguridad son las recomendadas por defecto (la tabla de arriba), sin una
  política de contenido a medida: ya son compatibles con la documentación en `/docs`. Verificado a
  mano en Chrome: `/docs` carga sin errores de CSP y "Try it out" en `GET /api/health` responde
  200 con las cabeceras de seguridad y `x-request-id`.
