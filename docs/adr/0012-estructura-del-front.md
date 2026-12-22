# 0012. Estructura del front y dónde viven sus tests

- Estado: aceptada
- Fecha: 2026-12-22

## Contexto

LIS-12 dejó el front con una estructura mínima (`app/`, `pages/`, `features/`, `shared/`) y los
tests en `apps/web/src/tests/`. Antes de construir pantallas hacía falta fijar una estructura que
diga dónde va cada pieza, porque `/implementar-hu-front` la usa como regla.

## Decisión

- Carpetas por tipo de pieza (`pages`, `components`, `modals`, `hooks`, `domain`, `machines`,
  `store`, ...) y, adentro, una carpeta por unidad con su barrel, sus tests y sus piezas privadas.
  El detalle está en [`apps/web/CLAUDE.md`](../../apps/web/CLAUDE.md).
- Los tests viven en `__test__/`, junto a lo que prueban. Reemplaza, solo en eso, lo que decía el
  [ADR 0011](0011-stack-del-front.md) sobre `apps/web/src/tests/`.
- Coverage del front: 80 % global y 90 % en `domain/`, `machines/` y `utils/`, el equivalente a los
  services del back ([ADR 0006](0006-testing-y-coverage.md)).
- Los datos del servidor siguen con TanStack Query (ADR 0011). Jotai y XState son las herramientas
  elegidas para estado global y flujos, y se instalan cuando una HU los necesite.

## Alternativas consideradas

- Mantener `features/<dominio>/`: agrupa por dominio, pero deja abierto dónde va cada tipo de
  pieza dentro de cada feature.
- SWR para los datos remotos: TanStack Query ya está configurado y cumple el mismo rol.
- 90 % de coverage global: empuja a testear JSX sin lógica.

## Consecuencias

- Lo de una pantalla queda junto y se borra o se mueve entero.
- Hay más archivos chicos (`index.ts` por unidad) que con archivos sueltos.
- El back mantiene sus tests en `src/tests/`: las dos apps no siguen la misma convención.
