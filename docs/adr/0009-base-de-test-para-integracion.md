# 0009. Base de test para los tests de integración

- Estado: aceptada
- Fecha: 2026-12-21

## Contexto

Hasta ahora los tests de `services` y rutas usan dobles (`createFakePrisma`, repositories falsos):
alcanza para probar reglas de negocio, pero no prueba que el esquema real de Postgres (tipos,
constraints, enums) se comporte como se espera. LIS-8 suma la tabla `spaces` con un enum de
Postgres (`space_type`) que hay que validar contra la base real, no solo contra TypeScript.

## Decisión

- Una base nueva, **`web_gastos_test`**, en el mismo contenedor de Postgres que ya usa el
  entorno local (no un contenedor aparte). La URL vive en `DATABASE_URL_TEST`, con
  `LOCAL_TEST_DATABASE_URL` (`apps/api/src/tests/helpers/test-database.ts`) como valor por
  defecto si la variable no está seteada.
- `yarn docker:migrate` migra **las dos bases**: primero `web_gastos` con el servicio `prisma`,
  después `web_gastos_test` con el servicio nuevo `prisma-test` (mismo `DATABASE_URL`, apuntando
  a la base `_test`). `prisma migrate deploy` crea la base si todavía no existe, así que no hace
  falta un script de inicialización aparte. `yarn docker:migrate:test` migra solo la de test.
- En CI, un `service container` `postgres:18-alpine` con `POSTGRES_DB: web_gastos_test` y un paso
  `prisma migrate deploy` (con `DATABASE_URL` apuntando a esa base) antes de correr los tests: en
  Linux el `schema-engine` de Prisma no está bloqueado, así que no hace falta Docker dentro del
  job.
- Los tests de integración corren siempre, dentro de `yarn test` y `yarn test:coverage` (en la PC
  y en CI), con el sufijo `*.integration.test.ts`. No hay `skipIf` ni un script aparte: si no hay
  base levantada, el helper `createTestPrisma()` tira un error que dice qué correr
  (`yarn db:up` y `yarn docker:migrate`).
- El helper se niega a devolver una URL cuya base no termine en `_test`, para que un
  `DATABASE_URL_TEST` mal puesto no toque datos de desarrollo.
- Aislamiento entre tests: cada uno borra por `id` lo que crea en un `afterEach`. No se trunca
  ninguna tabla, así los archivos de test pueden correr en paralelo sin pisarse.

## Alternativas consideradas

- **Contenedor de Postgres aparte para test**: un servicio más en `docker-compose.yml` y otro en
  CI; la base ya corre en el mismo motor, así que es una base nueva y no un contenedor nuevo.
- **Un schema de Postgres aparte** (`test` en vez de `public`) dentro de la misma base: Prisma
  Migrate asume un único schema por `DATABASE_URL` salvo configuración extra; separar por base
  es más simple y más parecido a cómo se despliega en producción.
- **Testcontainers**: levanta y migra una base por corrida de tests, sin estado entre corridas.
  Suma una dependencia nueva y, en Windows con Smart App Control, vuelve a chocar con el
  `schema-engine` nativo si corre las migraciones por fuera de Docker.

## Consecuencias

- Los tests de integración necesitan Postgres arriba (`yarn db:up` + `yarn docker:migrate`) tanto
  en la PC como, implícitamente, en CI (el workflow lo resuelve solo).
- Agregar una tabla nueva implica migrar las dos bases; `yarn docker:migrate` ya lo hace en un
  solo comando.
- Si un test de integración no limpia lo que crea, puede dejar basura en `web_gastos_test`: por
  eso la limpieza por `id` en `afterEach` es obligatoria, no una sugerencia.
