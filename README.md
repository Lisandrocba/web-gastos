# web-gastos

Web para llevar los gastos mensuales del hogar, y a futuro de empresas. Espacios compartidos,
carga de gastos por voz o comprobante, alertas y un asistente con IA que recomienda cómo usar el
dinero. React + Fastify + PostgreSQL.

Las reglas del proyecto, la estructura y los comandos están en [`CLAUDE.md`](CLAUDE.md).

## Entorno local

Requisitos: Node 24 y [Docker Desktop](https://www.docker.com/products/docker-desktop/) abierto.

### Primera vez

```bash
corepack enable                           # usa la versión de Yarn del repo
yarn install                              # también activa los hooks de git (ver "Hooks de git")
cp apps/api/.env.example apps/api/.env    # completar BETTER_AUTH_SECRET (ver el comentario)
yarn db:up                                # PostgreSQL en Docker
yarn docker:migrate                       # crea las tablas
```

### Día a día

```bash
yarn db:up        # si Postgres no está arriba
yarn dev          # API (http://localhost:3000, recarga al guardar) y web (http://localhost:5173)
yarn dev:api      # solo la API
yarn dev:web      # solo la web
```

Sin Node en la PC, o para probar la imagen: `yarn docker:up` levanta Postgres y la API en
contenedores (misma URL; no recarga al guardar, se reconstruye con cada `docker:up`).

### Apuntar la web a otra API

Por defecto, la web llama a la API en su **mismo origen**, con rutas relativas (`/api/...`): en
desarrollo, Vite reenvía todo lo que empieza con `/api` a `http://localhost:3000`
(`server.proxy` en `apps/web/vite.config.ts`), así que `yarn dev:web` sin la API levantada
muestra un error de servidor (no de red) en las pantallas que la consultan. En producción, el
hosting de la web tiene que reenviar `/api/*` de la misma forma.

Para que la web llame a otra dirección (por ejemplo, una API ya desplegada), copiá
`apps/web/.env.example` a `apps/web/.env` y completá `VITE_API_URL`:

```bash
cp apps/web/.env.example apps/web/.env
# VITE_API_URL=https://api.ejemplo.com
```

Vacía o sin definir equivale a "mismo origen". Ver `specs/base-del-front.md` ("Conexión con la
API") y [ADR 0014](docs/adr/0014-api-en-el-mismo-origen.md).

### Scripts de Docker

| Script                                   | Qué hace                                                                                                                      |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `yarn db:up` / `yarn db:down`            | Levanta o baja solo PostgreSQL                                                                                                |
| `yarn docker:up`                         | PostgreSQL + API en contenedor                                                                                                |
| `yarn docker:logs`                       | Logs de la API en contenedor                                                                                                  |
| `yarn docker:down`                       | Baja todo. Los datos quedan guardados en el volumen                                                                           |
| `yarn docker:reset`                      | Baja todo y **borra las dos bases locales** (`web_gastos` y `web_gastos_test`). Después: `yarn db:up` y `yarn docker:migrate` |
| `yarn docker:migrate`                    | Aplica las migraciones pendientes en `web_gastos` y `web_gastos_test`                                                         |
| `yarn docker:migrate:test`               | Aplica las migraciones pendientes solo en `web_gastos_test`                                                                   |
| `yarn docker:migrate:new <nombre>`       | Crea una migración a partir de `schema.prisma` y la aplica                                                                    |
| `yarn docker:prisma <comando>`           | Cualquier comando de la CLI de Prisma, ej. `migrate status`                                                                   |
| `yarn workspace @web-gastos/api db:seed` | Corre `prisma/seed.ts` (hoy vacío)                                                                                            |

Las migraciones corren dentro de un contenedor Linux porque en Windows con Smart App Control el
motor de Prisma queda bloqueado ([ADR 0007](docs/adr/0007-docker-para-el-entorno-local.md)).

Para cambiar usuario, contraseña o puertos, copiá `.env.example` a `.env` en la raíz y ajustá
`DATABASE_URL` en `apps/api/.env`. Conexión por defecto desde la PC:
`postgresql://gastos:gastos@localhost:5432/web_gastos`.

## Probar la API

Con la API levantada, abrí **http://localhost:3000/docs** (Swagger). Ahí están todos los
endpoints con sus parámetros, ejemplos y posibles errores, y se pueden llamar con "Try it out":

1. `POST /api/auth/sign-up/email` para crear un usuario (o `sign-in/email` si ya existe):

   ```json
   { "name": "Ana", "email": "ana@example.com", "password": "una-clave-segura" }
   ```

2. El navegador guarda la cookie de sesión y la manda sola. Las rutas con candado ya responden.
3. `GET /api/auth/get-session` muestra el usuario logueado; `POST /api/auth/sign-out` cierra la
   sesión.

El JSON de OpenAPI está en http://localhost:3000/docs/json, por si querés importarlo en Postman o
Insomnia. La documentación no se publica en producción.

### Inicio de sesión con Google

El flujo completo no se puede probar desde "Try it out" (Google redirige al navegador, no a
Swagger), pero sí se puede armar el cliente de desarrollo y probarlo a mano:

1. En [Google Cloud Console](https://console.cloud.google.com/apis/credentials), creá un cliente
   OAuth de tipo **"Aplicación web"**. Como **URI de redirección autorizada**, poné exactamente:

   ```
   http://localhost:3000/api/auth/callback/google
   ```

2. Si el proyecto está en modo de prueba (lo habitual para desarrollo), agregá tu propio email en
   **"Usuarios de prueba"** de la pantalla de consentimiento: si no, Google rechaza el login.
3. Copiá el `Client ID` y el `Client secret` a `apps/api/.env` (`GOOGLE_CLIENT_ID` y
   `GOOGLE_CLIENT_SECRET`) y reiniciá la API.
4. Desde `/docs`, "Try it out" de `POST /api/auth/sign-in/social` con
   `{ "provider": "google" }`: la respuesta trae `url`. Abrila en la misma pestaña (o copiala a
   una nueva): Google pide cuenta y permiso, y vuelve a la web logueada (`http://localhost:5173/`
   por defecto).
5. Con la cookie puesta, `GET /api/users/me` en `/docs` devuelve el usuario.

Cada dev crea su propio cliente: no hay que repartir un secreto ni tocar la configuración de
otra persona. Ver `specs/auth.md` ("Inicio de sesión con Google") para las reglas del flujo.

Desde la terminal, con la cookie en un archivo:

```bash
curl -c cookies.txt -H "Content-Type: application/json" \
  -d '{"email":"ana@example.com","password":"una-clave-segura"}' \
  http://localhost:3000/api/auth/sign-in/email
curl -b cookies.txt http://localhost:3000/api/auth/get-session
```

## Calidad

```bash
yarn lint && yarn typecheck && yarn format:check && yarn test:coverage
```

Los tests necesitan Postgres arriba y migrado (`yarn db:up` + `yarn docker:migrate`): hay tests
de integración que corren contra una base real (`web_gastos_test`), ver
[ADR 0009](docs/adr/0009-base-de-test-para-integracion.md).

### Hooks de git

`yarn install` deja activos dos hooks de git (Husky + lint-staged, sin binarios nativos, ver
[ADR 0015](docs/adr/0015-chequeos-locales-con-husky.md)) que adelantan a la PC parte de los
chequeos de arriba:

| Hook         | Qué corre                                                                  | Cuándo frena                                                |
| ------------ | -------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `pre-commit` | Sobre los archivos en stage: Prettier (corrige) y después ESLint           | Cualquier error o advertencia de ESLint (nunca por formato) |
| `pre-push`   | `yarn typecheck` y después `yarn test:no-db` (web, `shared`, `api-client`) | Un error de tipos o un test que falla                       |

No reemplazan la CI, que sigue siendo la fuente de verdad. Para saltear un hook en una emergencia:
`git commit --no-verify` (o `-n`), `git push --no-verify` (en `push`, `-n` simula el push y no
saltea nada) o `HUSKY=0` antes del comando. Si un hook falla con
`husky - command not found in PATH=...`, es que el programa que disparó el commit o el push (por
ejemplo, un editor abierto desde el ícono y no desde una terminal) no tiene `yarn` en el `PATH`:
abrilo desde una terminal con `corepack enable` ya corrido, o agregá el `PATH` en
`~/.config/husky/init.sh` (Husky lo carga antes de cada hook).
