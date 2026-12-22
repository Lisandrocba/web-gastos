# Web Gastos

Web para llevar los gastos mensuales de un hogar (y más adelante de una empresa). Cada usuario
tiene sus **espacios** (hogar o empresa) y puede invitar a otras personas con un rol.

Responder y documentar siempre en **español (Argentina)**.

## Stack

| Capa          | Tecnología                                                                 |
| ------------- | -------------------------------------------------------------------------- |
| Monorepo      | Yarn 4 workspaces (vía Corepack)                                           |
| Back          | Node 24 + Fastify 5 + TypeScript, validación con Zod                       |
| Base de datos | PostgreSQL + Prisma 7                                                      |
| Auth          | Better Auth (email/contraseña + Google)                                    |
| Tests         | Vitest + coverage v8                                                       |
| Front         | React 19 + Vite + TypeScript + millo-ui + TanStack Query + TanStack Router |

Las decisiones y su porqué están en [`docs/adr/`](docs/adr/). Las especificaciones funcionales,
en [`specs/`](specs/).

## Estructura del repo

```
apps/
  api/          Back (Fastify)
  web/          Front (Vite + React)
packages/
  shared/       Constantes, tipos y utilidades que usan el front y el back
specs/          Una spec en markdown por funcionalidad
docs/adr/       Decisiones de arquitectura
.claude/        Comando /implementacion-hu y sus agentes
```

## Comandos

```bash
corepack enable          # una sola vez, para usar la versión de Yarn del repo
yarn install
yarn db:up               # Postgres local con Docker (espera a que esté sano)
yarn docker:migrate      # aplica las migraciones pendientes en web_gastos y web_gastos_test
yarn dev                 # levanta la API (http://localhost:3000/docs) y la web
                         # (http://localhost:5173) juntas, con los logs de las dos prefijados
yarn dev:api             # levanta solo la API
yarn dev:web             # levanta solo la web
yarn test                # tests de todos los workspaces (necesita Postgres arriba, ver "Tests")
yarn test:coverage       # tests + umbrales de coverage
yarn lint && yarn typecheck && yarn format:check

yarn docker:migrate:new <nombre>   # crea y aplica una migración nueva (queda en prisma/migrations)
yarn docker:migrate:test # aplica las migraciones pendientes solo en web_gastos_test
yarn docker:up           # Postgres + API en contenedor, sin Node local
yarn docker:logs         # logs de la API en contenedor
yarn docker:down         # baja todo; los datos quedan en el volumen
yarn docker:reset        # baja todo y BORRA las dos bases locales (web_gastos y web_gastos_test);
                         # después correr yarn db:up y yarn docker:migrate
yarn workspace @web-gastos/api db:seed   # corre prisma/seed.ts (hoy vacío)
```

Docker y sus scripts están explicados en el README y en `docs/adr/0007-docker-para-el-entorno-local.md`.

Antes de dar una tarea por terminada tienen que pasar: `yarn lint`, `yarn typecheck`,
`yarn test:coverage` y `yarn format:check`. GitHub Actions corre esos mismos chequeos (más
`yarn build`) en cada PR y en cada push a `dev` y `main` (`.github/workflows/ci.yml`, ver
`docs/adr/0008-integracion-continua.md`).

## Back: estructura de `apps/api/src`

```
app.ts                 Arma la app (plugins + módulos). No levanta el server.
server.ts              Carga el .env, valida variables y hace listen.
config/                env.ts (variables validadas con Zod), database.ts, app.config.ts,
                       openapi.config.ts (sessionSecurity para documentar rutas protegidas)
plugins/               Infraestructura transversal: prisma, auth, cors, swagger, error-handler,
                       security-headers, request-id
hooks/                 Hooks reutilizables, ej. require-session.hook.ts
modules/<modulo>/      Una carpeta por dominio (ver abajo)
shared/errors/         AppError y sus subclases (NotFoundError, ForbiddenError, ...)
shared/schemas/        Schemas Zod comunes a todos los módulos (ej. errorResponseSchema)
shared/utils/          Funciones puras sin dependencias del dominio
shared/types/          Tipos globales (ej. extensión de los tipos de Fastify)
tests/<modulo>/        Tests, espejando la estructura de src
generated/             Cliente de Prisma generado (no se versiona, no se edita)
```

Módulos previstos: `auth`, `users`, `spaces`, `members`, `expenses`. `health` es el
**módulo de referencia**: copiar su forma al crear uno nuevo. Las carpetas de `shared/` y los
archivos de un módulo se crean cuando hacen falta, no antes.

### Capas de un módulo

| Archivo             | Responsabilidad                                                            | No puede                                 |
| ------------------- | -------------------------------------------------------------------------- | ---------------------------------------- |
| `<m>.routes.ts`     | Declara endpoints, schemas Zod y preHandlers (ej. `requireSession`)        | Tener lógica                             |
| `<m>.controller.ts` | Traduce HTTP ↔ service: lee params/body/user, elige el status              | Usar Prisma ni decidir reglas de negocio |
| `<m>.service.ts`    | Reglas de negocio y permisos. Lanza `AppError`                             | Conocer Fastify, `request` o `reply`     |
| `<m>.repository.ts` | Único lugar que usa Prisma para ese dominio                                | Tener reglas de negocio                  |
| `<m>.schema.ts`     | Schemas Zod de request y response                                          |                                          |
| `<m>.types.ts`      | Tipos del módulo (preferir `z.infer` de los schemas)                       |                                          |
| `index.ts`          | Arma las dependencias (repository → service → controller) y registra rutas |                                          |

- Cada capa se crea con una función fábrica que recibe sus dependencias:
  `createSpacesService({ spacesRepository })`. Así los tests pasan dobles sin magia.
- Las dependencias van en un solo sentido: routes → controller → service → repository.
- Los módulos se hablan a través de sus services, nunca leyendo el repository de otro módulo.

## Front: estructura de `apps/web/src`

```
main.tsx            Punto de entrada: fuentes, estilos de millo-ui, QueryClient, router y render.
                     Sin lógica.
app/                 Armado de la app: App.tsx, AppProviders.tsx (tema + Query), router.tsx,
                     query-client.ts
pages/               Una página por ruta (HomePage.tsx). Arma la pantalla; si crece, pasa a
                     pages/<pagina>/ con sus piezas.
features/<dominio>/  Lo de un dominio que usan varias páginas: componentes, hooks de TanStack
                     Query y llamadas a la API (spaces, expenses). Se crea con la primera HU que
                     lo necesite.
shared/              Componentes, hooks y utilidades del front sin dominio. Se crea cuando
                     aparece el segundo uso.
tests/               Tests, espejando src (tests/pages/HomePage.test.tsx) + helpers/ y setup.ts
```

- Componentes de React en archivos `PascalCase.tsx` con el mismo nombre que el componente
  (`HomePage.tsx` exporta `HomePage`), exports con nombre (sin `default`). El resto de los
  archivos en `kebab-case.ts`, como en la API.
- La UI se arma con componentes de millo-ui. Antes de escribir CSS propio, buscar el componente o
  el token; el CSS propio usa las custom properties de millo-ui, nunca valores fijos.
- Textos para el usuario en español; montos siempre con `formatMoney` de `@web-gastos/shared`.
- Las dependencias se pasan por props o providers (como las fábricas del back): `App` recibe el
  router y el `QueryClient` para que los tests usen los suyos.
- Nada de llamadas a la API desde componentes de página sin pasar por TanStack Query (lo detalla
  LIS-13).
- Toda la app queda dentro de `<ThemeSystem theme="system">` (ver `app/AppProviders.tsx`) y del
  `QueryClientProvider` de TanStack Query, armados una sola vez en `main.tsx`.
- Ruteo con TanStack Router, con las rutas declaradas en código (sin generador de rutas por
  archivos): ver `app/router.tsx`.

## Reglas de código

El código lo van a leer personas. Priorizar que se entienda de una pasada antes que la brevedad.

- **Nombres que expliquen la intención.** Identificadores en inglés (`createExpense`,
  `amountCents`); textos para el usuario, comentarios y docs en español.
- **Funciones cortas y con un solo trabajo.** Si hace falta un comentario para separar
  "partes" de una función, son dos funciones.
- **Early return** en lugar de `if` anidados.
- **Sin números ni strings mágicos**: constantes con nombre.
- **Comentarios para el porqué**, no para el qué. JSDoc corto en funciones exportadas no obvias.
- **Nada de `any`.** Si un tipo externo es incómodo, encapsularlo en un solo lugar.
- **Imports con extensión `.ts`** (`./app.ts`). El build los reescribe a `.js`.
- **Sin abstracciones "por las dudas".** Se generaliza cuando aparece el segundo caso real.
- Errores de negocio con las clases de `shared/errors/app-error.ts`, con un `code` estable
  en MAYÚSCULAS (`SPACE_NOT_FOUND`) y un mensaje para mostrar al usuario.
- Formato y estilo: lo resuelven Prettier y ESLint, no se discute en el review.

## Reglas del dominio

- **Montos siempre enteros en centavos** (`amountCents: number`). Convertir solo con
  `toCents` / `fromCents` / `formatMoney` de `@web-gastos/shared`. En requests, validar con
  `moneySchema` / `amountCentsSchema` / `currencyCodeSchema` de `@web-gastos/shared`.
- Moneda por espacio, `ARS` por defecto (`DEFAULT_CURRENCY`).
- Roles de un espacio: `OWNER`, `EDITOR`, `VIEWER` (`MEMBER_ROLES` en shared).
  - `VIEWER` solo lee. `EDITOR` carga y edita gastos. `OWNER` además gestiona miembros y el espacio.
- **Toda operación sobre un espacio valida en el service que el usuario sea miembro y tenga el
  rol necesario.** Nunca confiar en que el front ya lo chequeó.
- Lo que carga la IA (comprobantes, voz) **siempre** lo confirma el usuario antes de guardarse.
- No hay integración con bancos ni billeteras.

## API

- Prefijo `/api`. Better Auth vive en `/api/auth/*` y maneja registro, login y sesión.
- Rutas protegidas con `preHandler: requireSession`; después de eso `request.user` existe.
- Todas las respuestas de error tienen la forma `{ error: { code, message, details? } }`
  (`errorResponseSchema` en `shared/schemas/error-response.schema.ts`).
- Documentación OpenAPI en `/docs` (fuera de producción), generada desde los schemas Zod.

### Documentación de endpoints (obligatoria)

**Todo endpoint nuevo o modificado queda documentado en `/docs` en el mismo PR.** No hay un
documento aparte: la documentación sale del `schema` de cada ruta, así que documentar es
completar ese `schema`:

- `tags`: el del módulo. Si el módulo es nuevo, sumar su tag con descripción en `TAGS` de
  `plugins/swagger.plugin.ts`.
- `summary` corto y, si hay reglas que no se ven en los schemas (permisos por rol, efectos), un
  `description`.
- `params`, `querystring` y `body` con schemas Zod. Cada campo no obvio con
  `.meta({ description, example })`; los montos con un ejemplo en centavos.
- `response`: la respuesta exitosa y **cada error que puede devolver** (400, 401, 403, 404, 409)
  con `errorResponseSchema`. El `.meta({ description })` del schema es el texto de la respuesta.
- Rutas protegidas con `requireSession`: `security: sessionSecurity` (de `config/openapi.config.ts`)
  y `401: errorResponseSchema`.

`tests/plugins/swagger.plugin.test.ts` falla si una ruta queda sin tag, sin summary, sin
respuesta exitosa o sin `security` teniendo 401. Las rutas de Better Auth (`/api/auth/*`) se
documentan aparte en `modules/auth/auth.openapi.ts`: si se habilita otro flujo de auth, sumarlo
en su lista.

Ejemplo:

```ts
app.get(
  '/spaces/:spaceId/expenses',
  {
    preHandler: requireSession,
    schema: {
      tags: ['expenses'],
      summary: 'Gastos de un espacio',
      description: 'Cualquier miembro del espacio puede verlos.',
      security: sessionSecurity,
      params: spaceParamsSchema,
      querystring: listExpensesQuerySchema,
      response: {
        200: expenseListResponseSchema,
        401: errorResponseSchema,
        403: errorResponseSchema,
        404: errorResponseSchema,
      },
    },
  },
  controller.list,
)
```

Para probar a mano: `yarn dev`, abrir http://localhost:3000/docs, registrarse con
`POST /api/auth/sign-up/email` (o `sign-in/email`) y usar "Try it out" en el resto: el navegador
guarda la cookie de sesión y la manda sola.

## Base de datos

- Cambios de esquema en `apps/api/prisma/schema.prisma` + migración con
  `yarn docker:migrate:new <nombre_en_snake_case>` (o `db:migrate` si el motor de Prisma corre en
  la PC). Nunca escribir el SQL a mano ni editar una migración ya mergeada.
- Tablas en `snake_case` con `@@map`, modelos en `PascalCase`.
- Columnas: en las tablas de dominio (`spaces`, y las que sigan), `snake_case` con `@map`
  (`createdAt DateTime @map("created_at")`). Las tablas de Better Auth (`user`, `session`, ...)
  quedan con las columnas camelCase que genera su CLI; no se tocan a mano.
- `yarn docker:migrate` aplica las migraciones pendientes en `web_gastos` **y** en
  `web_gastos_test` (ver "Tests" y `docs/adr/0009-base-de-test-para-integracion.md`).

## Tests

- Viven en `apps/api/src/tests/<modulo>/` con el nombre del archivo que prueban
  (`spaces.service.test.ts`).
- **Services**: tests unitarios con repositories falsos (`vi.fn()`). Cubrir caminos felices,
  permisos y cada error que se lanza.
- **Rutas**: tests de integración con `buildTestApp()` y `app.inject` (ver
  `tests/helpers/test-app.ts`).
- **Contra la base real** (ej. constraints o enums que TypeScript no puede probar):
  `*.integration.test.ts` en `tests/database/`, con el `PrismaClient` que arma
  `createTestPrisma()` (`tests/helpers/test-database.ts`). Corren siempre, dentro de `yarn test` y
  `yarn test:coverage`, en la PC y en CI; necesitan `yarn db:up` + `yarn docker:migrate` (si no,
  fallan con un mensaje que dice qué levantar). Cada test borra por `id` lo que crea en un
  `afterEach`, sin truncar tablas.
- Nombres de tests en español, describiendo comportamiento: `'responde 403 si el usuario es lector'`.
- Estructura Arrange / Act / Assert separada por líneas en blanco.
- **Coverage mínimo: 80 % global y 90 % en `*.service.ts`.** El build de tests falla si no llega.

### Tests del front

- Viven en `apps/web/src/tests/`, espejando `src` (`tests/pages/HomePage.test.tsx`), más
  `tests/helpers/` (ej. `render-app.tsx`) y `tests/setup.ts`.
- Vitest + jsdom + Testing Library + `@testing-library/jest-dom`, con imports explícitos de
  `vitest` (sin globals). Se busca por rol y texto visible
  (`getByRole('heading', { name: ... })`), nunca por clases ni estructura del DOM.
- Las páginas se prueban con `renderApp(path)` (la app completa, con un router en memoria y un
  `QueryClient` propios).
- Mismos nombres en español y Arrange / Act / Assert que el back.
- **Coverage: 80 % global**, sin services (la web no tiene): no aplica el umbral del 90 %.
  `main.tsx` queda afuera del cálculo (sin lógica, es el punto de entrada).

## Specs, ADRs y Linear

- Cada funcionalidad tiene su spec en `specs/<funcionalidad>.md` (ver `specs/_plantilla.md`).
  Se actualiza en el mismo PR que cambia el comportamiento.
- **Spec primero**: antes de escribir código para una HU, la spec se redacta o actualiza a partir
  de la HU y el usuario la aprueba. El código y los tests se escriben contra ella.
- Las decisiones técnicas que cuesta revertir van como ADR en `docs/adr/`.
- Las HUs viven en Linear (equipo LIS). Ramas `lis-<n>-<descripcion-corta>` creadas desde `dev`,
  PR contra `dev` (`main` es producción) y el ID en el título del PR. Para implementar una HU usar
  `/implementacion-hu <link de Linear>`.
- Estados en Linear: `In Progress` al empezar la HU, `In Review` cuando la rama está pusheada y el
  PR listo (con un comentario que enlaza PR y spec), `Done` al mergear en `dev`. Los dos primeros
  los mueve `/implementacion-hu`; `Done` lo mueve la integración GitHub ↔ Linear. Solo se mueve
  hacia adelante: si la integración ya la adelantó, no se toca.
- El MCP de Linear (`https://mcp.linear.app/mcp`) tiene que estar conectado en Claude Code. Si
  `claude mcp list` no lo muestra: `claude mcp add --transport http linear https://mcp.linear.app/mcp`
  y después `/mcp` para autenticarse con la cuenta de Linear.

## Entorno de desarrollo (Windows con Smart App Control)

Smart App Control bloquea binarios nativos sin firmar. Por eso:

- Vitest 4 con Vite 7 y rollup en WebAssembly (`resolutions` en el `package.json` raíz).
- Git por SSH, no HTTPS.
- El motor de migraciones de Prisma (`schema-engine`) es nativo y queda bloqueado: las
  migraciones se corren desde Docker con `yarn docker:migrate` y `yarn docker:migrate:new`
  (ver `docs/adr/0007-docker-para-el-entorno-local.md`).
