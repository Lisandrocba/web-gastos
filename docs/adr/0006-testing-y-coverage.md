# 0006. Testing y umbrales de coverage

- Estado: aceptada
- Fecha: 2026-12-21

## Contexto

Queremos confianza para cambiar código sin perseguir un número que lleve a tests sin valor.

## Decisión

- Vitest con coverage v8.
- Umbral de **80 % global** y **90 % en `*.service.ts`**, donde están las reglas de negocio. Los
  tests fallan si no se alcanza.
- Se excluyen del cálculo `server.ts`, `index.ts`, `*.types.ts`, los tests y el cliente generado.
- Services con tests unitarios; rutas con `app.inject` sobre la app completa.

## Alternativas consideradas

- 90 % global: empuja a testear configuración y glue code con poco valor.
- Sin umbral: el coverage se degrada sin que nadie lo note.

## Consecuencias

- Por Smart App Control (Windows bloquea el binario nativo de rolldown que usa Vite 8), se usa
  Vitest 4 con Vite 7 y rollup en WebAssembly (`resolutions` del `package.json` raíz). Cuando el
  entorno lo permita, se puede volver a Vitest 5 / Vite 8 quitando esas resoluciones.
