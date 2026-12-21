# 0008. Integración continua con GitHub Actions

- Estado: aceptada
- Fecha: 2026-12-21

## Contexto

CLAUDE.md pide que antes de dar una tarea por terminada pasen lint, formato, tipos y tests con
coverage. Hasta ahora eso dependía de que cada uno lo corriera a mano. Queremos que un PR contra
`dev` o `main` no se pueda mergear con esos chequeos en rojo.

## Decisión

- Un workflow, [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml), que corre en cada
  pull request y en cada push a `dev` y `main`.
- Un solo job en `ubuntu-latest`, en este orden: `yarn install --immutable`, `yarn lint`,
  `yarn format:check`, `yarn typecheck`, `yarn build` y `yarn test:coverage`. Son los mismos
  scripts que se corren en la PC, así no hay dos definiciones de "está bien".
- Node sale de `.nvmrc` y Yarn de `packageManager` vía Corepack. El cache de Yarn se guarda con
  `actions/cache` usando el hash de `yarn.lock`.
- Los umbrales de coverage (80 % global, 90 % en services) siguen viviendo en cada
  `vitest.config.ts` (ver [0006](0006-testing-y-coverage.md)): si no se alcanzan, el paso falla.
  El reporte queda como artifact de la corrida durante 7 días.
- Por ahora **no hay Postgres en CI**: los tests usan un Prisma falso (`createFakePrisma`). Cuando
  aparezcan tests contra una base real, se suma un service container `postgres:18-alpine` y
  `prisma migrate deploy` antes de los tests.

## Alternativas consideradas

- Un job por chequeo en paralelo: más rápido de leer en la UI, pero cada job repite checkout,
  Node e install, y hoy el total tarda pocos minutos.
- `cache: yarn` de `actions/setup-node`: detecta el cache con el Yarn global del runner (1.x)
  antes de activar Corepack, así que guardaría la carpeta equivocada.

## Consecuencias

- Para que el check sea obligatorio hay que marcarlo como requerido en la protección de `main`
  (y de `dev` si se quiere) desde la configuración del repo en GitHub.
- En CI también se usa rollup en WebAssembly por las `resolutions` del `package.json`; es más
  lento que el nativo pero evita diferencias entre la PC y CI.
