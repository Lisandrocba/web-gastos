---
description: Implementa una HU de Linear con tres agentes (planificador, implementador y tester)
argument-hint: <link o ID de la HU en Linear, ej. https://linear.app/.../issue/LIS-12/...>
---

# Implementación de HU

Vas a coordinar la implementación de la HU **$ARGUMENTS** usando tres subagentes:
`planificador-hu`, `implementador-hu` y `tester-hu`. Vos sos el orquestador: no escribís código
de producción, pasás contexto entre agentes y hablás con el usuario.

Respondé siempre en español (Argentina). Antes de empezar, leé el `CLAUDE.md` de la raíz.

## Paso 0. Preparar

1. Si `$ARGUMENTS` está vacío, pedile al usuario el link de la HU y frená.
2. Sacá el identificador de la HU del link (ej. `LIS-12`).
3. Leé la HU con las herramientas MCP de Linear disponibles: título, descripción, criterios de
   aceptación, comentarios, sub-issues y links. Si no hay herramientas de Linear o falla el
   acceso, pedile al usuario que pegue el contenido de la HU y seguí con eso.
4. Verificá que el árbol de git esté limpio. Creá la rama desde `dev` actualizada
   (`git fetch && git switch dev && git pull`): `lis-<n>-<descripcion-corta-en-kebab-case>`.
   Si ya existe, preguntá si seguir en ella. `main` es producción: nunca partir de ahí.
5. Si la HU toca la base, verificá que Postgres esté arriba (`yarn db:up`) y las migraciones al
   día (`yarn docker:migrate`).

## Paso 1. Plan (agente `planificador-hu`)

1. Lanzá `planificador-hu` pasándole el contenido completo de la HU y la ruta donde guardar el
   plan: `.claude/planes/<ID>.md`.
2. El planificador devuelve el plan y una lista de **dudas técnicas**.
3. Si hay dudas, preguntáselas al usuario con `AskUserQuestion` (hasta 4 por vez, cada una con
   opciones concretas y la recomendada primero). Después pasale las respuestas al mismo
   planificador para que cierre el plan. Repetí hasta que no queden dudas abiertas.
4. Mostrale al usuario un resumen del plan (alcance, archivos, endpoints, cambios de base,
   casos de test) y **esperá su aprobación explícita** antes de seguir. Si pide cambios,
   volvé al planificador.

## Paso 2. Implementación (agente `implementador-hu`)

1. Lanzá `implementador-hu` con la ruta del plan aprobado.
2. Al terminar, tiene que reportar: archivos creados y modificados, migraciones, y el resultado
   de `yarn lint`, `yarn typecheck` y `yarn format:check`.
3. Si reporta un bloqueo o un desvío del plan, consultalo con el usuario antes de seguir.

## Paso 3. Tests (agente `tester-hu`)

1. Lanzá `tester-hu` con la ruta del plan y la lista de archivos que tocó el implementador.
2. El tester escribe los tests, corre `yarn test:coverage` y reporta el coverage.
3. Si encuentra un bug en el código de producción, **no lo arregla**: lo reporta. En ese caso
   volvé a lanzar `implementador-hu` con el bug y después de nuevo `tester-hu`. Máximo tres
   vueltas; si sigue fallando, explicale al usuario qué pasa y pedile cómo seguir.

## Paso 4. Cierre

1. Corré vos mismo `yarn lint`, `yarn typecheck`, `yarn format:check` y `yarn test:coverage`
   para confirmar que todo pasa.
2. Verificá que la spec de la funcionalidad en `specs/` quedó actualizada.
3. Verificá que cada endpoint nuevo o modificado aparece en `/docs` con tag, summary, ejemplos,
   errores y candado si requiere sesión (lo valida `tests/plugins/swagger.plugin.test.ts`, pero
   revisá también que las descripciones se entiendan).
4. Mostrale al usuario:
   - Qué se implementó, criterio de aceptación por criterio.
   - Coverage global y de los services tocados.
   - Decisiones tomadas y cualquier cosa que haya quedado fuera.
   - Un mensaje de commit propuesto: `LIS-<n>: <descripción en español>`.
5. Preguntá si querés hacer commit, push y abrir el PR contra `dev`. No hagas push ni abras el PR
   sin su OK.
