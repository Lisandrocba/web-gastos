# 0013. Paquete `@web-gastos/api-client`

- Estado: aceptada
- Fecha: 2026-12-23

## Contexto

LIS-13 necesitaba un cliente HTTP único hacia la API, con manejo de errores uniforme, que no
atara la web a Vite ni a un único consumidor: la misma lógica la va a usar una futura app mobile.
`apps/web/CLAUDE.md` ya reservaba la regla 7 ("acceso a datos") para este paquete.

## Decisión

- Nuevo workspace `packages/api-client` (`@web-gastos/api-client`): expone `createApiClient`
  (manda las cookies de sesión, corta a los 15 s, valida cada respuesta exitosa con un esquema Zod
  de `@web-gastos/shared`), un único tipo de error (`ApiError`, con `kind`, `status`, `code`,
  `requestId` y `details`), las políticas de TanStack Query (`shouldRetryQuery`,
  `isSessionExpiredError`), un `ApiClientProvider` de React y el primer hook, `useHealth`.
- El cliente recibe `fetch` por parámetro (por defecto el global): la app crea su instancia con
  la URL que corresponda y los tests pasan un `fetch` falso, sin MSW.
- Se exporta como fuente TypeScript (`"."` → `./src/index.ts`, sin `dist/`ni paso de build): lo
  consumen Vite (en la web) y Vitest (en los tests) directamente, igual que hoy `@web-gastos/shared`
  se consume desde su `dist/` compilado por separado.
- Las respuestas de la API que valida el cliente se definen en `@web-gastos/shared` (ver ADR 0004):
  la API y el cliente usan el mismo esquema Zod, así que un desajuste se ve como "respuesta
  inesperada" en vez de datos corruptos silenciosos.

## Alternativas consideradas

- Generar el cliente desde el OpenAPI de la API: suma una herramienta y un paso de generación;
  hoy la API solo tiene un endpoint sin sesión.
- Tipar las respuestas a mano en el cliente, sin validarlas en runtime: un cambio en la API
  rompería la web sin avisar hasta que una persona lo note.
- Cliente como singleton exportado por el paquete: no se puede inyectar un `fetch` distinto por
  test ni una URL distinta en runtime.
- Dejar los hooks de TanStack Query en la web: no sirven para la futura app mobile, que sí puede
  reusar el paquete.
- Compilar el paquete a `dist/`: paso extra sin beneficio mientras todo el consumo es dentro del
  mismo monorepo con Vite y Vitest, que ya entienden TypeScript.
- MSW para simular `fetch` en los tests: no hace falta porque el cliente ya recibe `fetch` por
  parámetro, y evita un `setup` global y la incompatibilidad del `AbortSignal` de jsdom.

## Consecuencias

- Cualquier pantalla pide datos con los hooks del paquete, nunca con `fetch` propio.
- Un endpoint nuevo primero mueve su esquema de respuesta a `@web-gastos/shared` y después suma su
  hook en `@web-gastos/api-client` (ver `apps/web/CLAUDE.md`).
- El Dockerfile de la API tiene que copiar el `package.json` de cada workspace nuevo para que
  `yarn install --immutable` siga funcionando, aunque la imagen no use ese workspace.
