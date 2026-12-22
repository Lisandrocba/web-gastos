# 0011. Stack del front

- Estado: aceptada
- Fecha: 2026-12-22

## Contexto

`apps/web` todavía no existía (LIS-12: "base del front", ver `specs/base-del-front.md`). Hacía
falta elegir el stack: bundler, librería de componentes, cliente de datos remotos, ruteo y cómo
servir las fuentes, todo sin romper el entorno de Windows con Smart App Control (ver
`docs/adr/0007-docker-para-el-entorno-local.md`), que bloquea binarios nativos sin firmar.

## Decisión

- **Vite 7 + React 19 + TypeScript**, con `@vitejs/plugin-react` 5 (usa Babel, no SWC ni oxc) en
  vez de `@vitejs/plugin-react-swc` o la versión 6 (que pide Vite 8 con `rolldown`, nativo): Vite
  queda fijado en 7.3.8 por la misma `resolution` de la raíz que ya usa `rollup` en WebAssembly
  (ADR 0006).
- **millo-ui** (`millo-ui@^1.1.0`, npm) como librería de componentes y de design tokens, sin
  Tailwind ni otro CSS-in-JS: trae su CSS ya compilado (`millo-ui/style.css`) y el sistema de
  temas `ThemeSystem` (`light` / `dark` / `system`).
- **Fuentes sirviéndose desde la propia web** con `@fontsource/inter` y `@fontsource/roboto`
  (JS + CSS + `woff2`/`woff`, sin binarios), con solo los pesos y el subconjunto de caracteres
  (latino) que usan los componentes y los tokens de millo-ui, en vez de pedirlas a Google Fonts:
  sin ese tercero en cada carga ni problema para una CSP futura.
- **TanStack Query** para datos remotos (sin consultas reales todavía en esta HU).
- **TanStack Router**, con las rutas declaradas en código (`createRoute` / `createRootRoute` /
  `addChildren`), sin `@tanstack/router-plugin` ni archivo `routeTree.gen.ts` generado.
- **Vitest + jsdom + Testing Library** para los tests, en `apps/web/src/tests/`, con el mismo
  umbral de coverage que el resto del repo (80 % global).

## Alternativas consideradas

- **React Router 8** (en modo librería): params tipados como `string | undefined` y search
  params sin validar; no se integra tan bien con los esquemas Zod de `@web-gastos/shared` que ya
  usa la API.
- **wouter**: más liviano, pero sin search params tipados ni loaders; se quedaría corto cuando
  aparezcan filtros de mes y categoría en la URL.
- **Rutas por archivos** (`@tanstack/router-plugin`, que genera `routeTree.gen.ts`): no es
  nativo pero agrega un paso de generación y un archivo que no se edita a mano; con dos páginas de
  prueba no se justifica. Se puede sumar más adelante sin cambiar la librería.
- **`@vitejs/plugin-react-swc`**: usa `@swc/core`, binario nativo que Smart App Control podría
  bloquear.
- **Google Fonts**: más simple, pero agrega un dominio externo a cada carga y complica una CSP
  futura.

## Consecuencias

- Los params y los search params de las rutas se tipan y validan con los mismos esquemas Zod que
  la API, sin duplicar validación.
- Sin code splitting automático por ahora: se suma con `.lazy()` por ruta cuando haga falta.
- Las rutas declaradas en código tienen más ceremonia (`getParentRoute`, `declare module` de
  registro) que el ruteo por archivos; vale la pena mientras el árbol de rutas sea chico.
- Si más adelante se sacan las `resolutions` de Vite/rollup del ADR 0006, se puede evaluar pasar a
  Vite 8 y a `@vitejs/plugin-react` 6.
