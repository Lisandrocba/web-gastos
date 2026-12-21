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
| Front         | React 19 + Vite + TypeScript + millo-ui + TanStack Query/Table (pendiente) |

Las decisiones y su porqué están en [`docs/adr/`](docs/adr/). Las especificaciones funcionales,
en [`specs/`](specs/).

## Estructura del repo

```
apps/
  api/          Back (Fastify)
  web/          Front (todavía sin inicializar)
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
yarn db:up               # Postgres local con Docker
yarn dev                 # levanta la API en modo watch
yarn test                # tests de todos los workspaces
yarn test:coverage       # tests + umbrales de coverage
yarn lint && yarn typecheck && yarn format:check
yarn workspace @web-gastos/api db:migrate   # crea y aplica una migración de Prisma
```

Antes de dar una tarea por terminada tienen que pasar: `yarn lint`, `yarn typecheck`,
`yarn test:coverage` y `yarn format:check`.

## Back: estructura de `apps/api/src`

```
app.ts                 Arma la app (plugins + módulos). No levanta el server.
server.ts              Carga el .env, valida variables y hace listen.
config/                env.ts (variables validadas con Zod), database.ts, app.config.ts
plugins/               Infraestructura transversal: prisma, auth, cors, swagger, error-handler
hooks/                 Hooks reutilizables, ej. require-session.hook.ts
modules/<modulo>/      Una carpeta por dominio (ver abajo)
shared/errors/         AppError y sus subclases (NotFoundError, ForbiddenError, ...)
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
  `toCents` / `fromCents` / `formatMoney` de `@web-gastos/shared`.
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
- Todas las respuestas de error tienen la forma `{ error: { code, message, details? } }`.
- Documentación OpenAPI en `/docs` (fuera de producción), generada desde los schemas Zod.

## Base de datos

- Cambios de esquema en `apps/api/prisma/schema.prisma` + migración con `db:migrate`.
  Nunca editar una migración ya mergeada.
- Tablas en `snake_case` con `@@map`, modelos en `PascalCase`.

## Tests

- Viven en `apps/api/src/tests/<modulo>/` con el nombre del archivo que prueban
  (`spaces.service.test.ts`).
- **Services**: tests unitarios con repositories falsos (`vi.fn()`). Cubrir caminos felices,
  permisos y cada error que se lanza.
- **Rutas**: tests de integración con `buildTestApp()` y `app.inject` (ver
  `tests/helpers/test-app.ts`).
- Nombres de tests en español, describiendo comportamiento: `'responde 403 si el usuario es lector'`.
- Estructura Arrange / Act / Assert separada por líneas en blanco.
- **Coverage mínimo: 80 % global y 90 % en `*.service.ts`.** El build de tests falla si no llega.

## Specs, ADRs y Linear

- Cada funcionalidad tiene su spec en `specs/<funcionalidad>.md` (ver `specs/_plantilla.md`).
  Se actualiza en el mismo PR que cambia el comportamiento.
- Las decisiones técnicas que cuesta revertir van como ADR en `docs/adr/`.
- Las HUs viven en Linear (equipo LIS). Ramas `lis-<n>-<descripcion-corta>` y el ID en el
  título del PR. Para implementar una HU usar `/implementacion-hu <link de Linear>`.

## Entorno de desarrollo (Windows con Smart App Control)

Smart App Control bloquea binarios nativos sin firmar. Por eso:

- Vitest 4 con Vite 7 y rollup en WebAssembly (`resolutions` en el `package.json` raíz).
- Git por SSH, no HTTPS.
- El motor de migraciones de Prisma (`schema-engine`) es nativo y puede quedar bloqueado:
  ver `docs/adr/0002-prisma-como-orm.md`.
