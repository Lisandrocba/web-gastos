# 0001. Monorepo con Yarn workspaces

- Estado: aceptada
- Fecha: 2026-12-21

## Contexto

El front y el back evolucionan juntos y comparten conceptos del dominio (roles, tipos de
espacio, manejo de montos). Tenerlos en repos separados obliga a sincronizar versiones a mano.

## Decisión

Un solo repo con Yarn 4 workspaces: `apps/api`, `apps/web` y `packages/shared`. Yarn se usa vía
Corepack (campo `packageManager`), con `nodeLinker: node-modules` para que Prisma, Vitest y los
editores funcionen sin configuración extra.

## Alternativas consideradas

- pnpm workspaces: muy bueno, pero se eligió Yarn por preferencia del equipo.
- Repos separados: más fricción para cambios que tocan front y back a la vez.
- Turborepo/Nx: innecesario por ahora; `yarn workspaces foreach -t` alcanza.

## Consecuencias

- Un PR puede cambiar front, back y shared juntos.
- `packages/shared` se compila a `dist/` antes de usarse (`yarn dev` y `yarn build` ya lo hacen).
- Las dependencias de un workspace se agregan con `yarn workspace <nombre> add <paquete>`.
