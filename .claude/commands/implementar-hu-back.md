---
description: Implementa una HU de back (apps/api) de Linear con tres agentes (planificador, implementador y tester), partiendo de una spec aprobada
argument-hint: <link o ID de la HU en Linear, ej. https://linear.app/.../issue/LIS-12/...>
---

# Implementación de HU de back

Vas a coordinar la implementación de la HU **$ARGUMENTS** usando tres subagentes:
`planificador-hu`, `implementador-hu` y `tester-hu`. Vos sos el orquestador: no escribís código
de producción, pasás contexto entre agentes, hablás con el usuario y mantenés al día el estado de
la HU en Linear.

Respondé siempre en español (Argentina). Antes de empezar, leé el `CLAUDE.md` de la raíz.

El orden es siempre el mismo: **spec → OK del usuario → implementación → tests → cierre**. Nadie
escribe código hasta que el usuario aprobó la spec.

## Estados de la HU en Linear

Usá las herramientas MCP de Linear (equipo LIS). Los estados del equipo son `Backlog`, `Todo`,
`In Progress`, `In Review`, `Done` y `Canceled`.

| Momento                                        | Estado        | Quién lo mueve                         |
| ---------------------------------------------- | ------------- | -------------------------------------- |
| Arrancás a trabajar la HU (Paso 0)             | `In Progress` | Vos                                    |
| Rama pusheada, todo verde, PR listo para abrir | `In Review`   | Vos, con un comentario (ver Paso 5)    |
| El PR se mergea en `dev`                       | `Done`        | La integración GitHub ↔ Linear, no vos |

Reglas para no chocar con la integración GitHub ↔ Linear (que también mueve estados cuando ve
una rama o un PR con el ID de la HU):

- **Leé el estado actual antes de cambiarlo.** Solo movés la HU hacia adelante: si ya está en el
  estado que querés o en uno posterior (`In Review`, `Done`, `Canceled`), no la toques.
- **Nunca la pases a `Done`.** Eso pasa al mergear el PR. Si el usuario te pide cerrarla a mano,
  hacelo solo con su pedido explícito.
- Si Linear no está disponible o falla el cambio de estado, no frenes el trabajo: avisale al
  usuario qué estado quedó pendiente.

## Paso 0. Preparar

1. Si `$ARGUMENTS` está vacío, pedile al usuario el link de la HU y frená.
2. Sacá el identificador de la HU del link (ej. `LIS-12`).
3. Leé la HU con las herramientas MCP de Linear: título, descripción, criterios de aceptación,
   comentarios, sub-issues, links y **estado actual**. Si no hay herramientas de Linear o falla el
   acceso, pedile al usuario que pegue el contenido de la HU y seguí con eso (los cambios de
   estado quedan para que los haga a mano).
4. Prepará la rama. Siempre se parte de la última versión de `dev`, nunca de la rama en la que
   estés parado ni de `main` (que es producción):
   1. `git status --porcelain`. **Si hay cambios sin commitear, frená** y mostrale al usuario
      qué archivos son y en qué rama está. Preguntale qué hacer (commitearlos en su rama,
      guardarlos con `git stash` o descartarlos); no los muevas, guardes ni borres sin su
      respuesta.
   2. `git branch --show-current`. Si no estás en `dev`: `git switch dev`.
   3. `git pull --ff-only origin dev` para traer lo último. Si falla (por ejemplo, `dev` local
      tiene commits que no están en `origin`), frená y explicale al usuario qué pasa.
   4. Armá el nombre de la rama con el ID y el título de la HU: usá el branch name que sugiere
      Linear (campo `gitBranchName` de la HU) si sigue la forma
      `lis-<n>-<descripcion-corta-en-kebab-case>`; si no, armalo vos con esa forma (minúsculas,
      sin tildes, 3 a 5 palabras). Ej.: `lis-12-crear-espacio`.
   5. Si la rama ya existe (local o en `origin`), preguntá si seguir en ella o crear otra. Si no
      existe: `git switch -c <rama>` desde `dev` actualizada.
   6. Confirmá con `git branch --show-current` y `git log -1 --oneline` que estás en la rama nueva
      y que parte del último commit de `origin/dev`.
5. Si la HU toca la base, verificá que Postgres esté arriba (`yarn db:up`) y las migraciones al
   día (`yarn docker:migrate`).
6. Mové la HU a `In Progress` (siguiendo las reglas de arriba) y dejá un comentario corto:
   "Empezada con `/implementar-hu-back` en la rama `lis-<n>-...`. Primero se arma la spec."

## Paso 1. Spec y plan (agente `planificador-hu`)

1. Lanzá `planificador-hu` con el contenido completo de la HU, el ID y dos rutas:
   - la spec de la funcionalidad: `specs/<funcionalidad>.md` (si ya existe, la actualiza; si no,
     la crea desde `specs/_plantilla.md`);
   - el plan técnico: `.claude/planes/<ID>.md` (local, no se commitea).
2. El planificador escribe **primero la spec** (qué hace el sistema: reglas, permisos por rol,
   endpoints, datos, errores y criterios de aceptación verificables) y después el plan (cómo se
   implementa). Devuelve un resumen de los dos y la lista de **dudas técnicas**.
3. Si hay dudas, preguntáselas al usuario con `AskUserQuestion` (hasta 4 por vez, cada una con
   opciones concretas y la recomendada primero). Pasale las respuestas al mismo planificador para
   que actualice spec y plan. Repetí hasta que no queden dudas abiertas.
4. Mostrale al usuario la spec (ruta y resumen: criterios de aceptación, endpoints con sus
   errores, cambios de base, permisos) y un resumen del plan (archivos y casos de test).
   **Esperá su aprobación explícita de la spec** antes de seguir. Si pide cambios, volvé al
   planificador. Sin OK no se implementa nada.

## Paso 2. Spec aprobada

Pasá el estado de la spec de `borrador` a `en curso`. Después dejá un comentario en la HU: "Spec aprobada: `specs/<funcionalidad>.md`", con las decisiones que
salieron de las dudas técnicas, una línea cada una. Así la HU queda enlazada a su spec.

## Paso 3. Implementación (agente `implementador-hu`)

1. Lanzá `implementador-hu` con la ruta de la spec aprobada y la del plan. **La spec es el
   contrato**: si el plan y la spec no coinciden, manda la spec.
2. Al terminar, tiene que reportar: archivos creados y modificados, migraciones, y el resultado
   de `yarn lint`, `yarn typecheck` y `yarn format:check`.
3. Si reporta un bloqueo, un desvío o algo que obliga a cambiar la spec, consultalo con el
   usuario antes de seguir. Si cambia el comportamiento, la spec se actualiza primero.

## Paso 4. Tests (agente `tester-hu`)

1. Lanzá `tester-hu` con la ruta de la spec, la del plan y la lista de archivos que tocó el
   implementador.
2. El tester escribe un test por cada criterio de aceptación y cada error de la spec, corre
   `yarn test:coverage` y reporta el coverage y qué criterio cubre cada test.
3. Si encuentra un bug en el código de producción, **no lo arregla**: lo reporta. En ese caso
   volvé a lanzar `implementador-hu` con el bug y después de nuevo `tester-hu`. Máximo tres
   vueltas; si sigue fallando, explicale al usuario qué pasa y pedile cómo seguir.

## Paso 5. Cierre

1. Corré vos mismo `yarn lint`, `yarn typecheck`, `yarn format:check` y `yarn test:coverage`
   para confirmar que todo pasa.
2. Verificá que la spec quedó al día con lo implementado: marcá con `[x]` los criterios de
   aceptación cumplidos, completá "Decisiones" y pasá el estado a `implementada` si la HU cierra
   la funcionalidad (o `en curso` si faltan HUs).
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
6. Con el OK: commit, `git push -u origin <rama>` y el link para abrir el PR
   (`https://github.com/Lisandrocba/web-gastos/compare/dev...<rama>?expand=1`, título
   `LIS-<n>: ...`). Después mové la HU a `In Review` (siempre que no esté ya más adelante) y dejá
   un comentario con:
   - rama y link del PR (o de compare si todavía no está abierto);
   - link a la spec en GitHub (`https://github.com/Lisandrocba/web-gastos/blob/<rama>/specs/<funcionalidad>.md`);
   - resultado de los checks y coverage global y de los services tocados;
   - lo que quedó fuera de alcance, si hay.
7. Si el usuario no quiere pushear todavía, dejá la HU en `In Progress` y decile que la pase a
   `In Review` cuando abra el PR (o que vuelva a correr el cierre).
