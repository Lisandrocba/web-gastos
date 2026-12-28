# Chequeos locales antes de commit y push

> Estado: implementada
> HUs: LIS-111

## Objetivo

Que los errores de formato, lint, tipos y tests aparezcan en la PC de quien programa antes de
llegar al PR, sin esperar a la CI de GitHub ([LIS-10 / LIS-15](base-del-front.md#integración-continua-lis-15)).
Dos hooks de git lo resuelven: uno rápido al commitear, sobre los archivos en stage, y otro un poco
más completo al pushear. La CI sigue siendo la fuente de verdad: los hooks se pueden saltear, la
CI no.

Es tooling del monorepo: no cambia ninguna pantalla, ningún endpoint ni ningún dato. Quien "usa"
esta funcionalidad es quien programa (una persona o un comando de Claude Code) al hacer
`git commit` y `git push` desde la raíz del repo.

## Reglas de negocio

### Instalación de los hooks

- Los hooks quedan activos solos al correr `yarn install` en la raíz del repo, sin pasos
  manuales, tanto en un clon nuevo como en uno existente que trae este cambio con `git pull`.
- Los hooks viven versionados en el repo (carpeta `.husky/`): todos corren los mismos.
- Se instalan con el script `postinstall` de la raíz y no con `prepare`, como pedía la HU: Yarn 4
  no corre `prepare` al instalar (la documentación de Husky indica `postinstall` para Yarn 2 en
  adelante). El efecto para quien programa es el mismo: `yarn install` y listo.
- Si `yarn install` corre donde no hay repo de git (por ejemplo, adentro de la imagen de Docker de
  la API, que no copia `.git`), la instalación de los hooks se saltea sola y `yarn install` no
  falla.
- Si los hooks se desactivaron a mano o se borró su configuración, `yarn husky` los vuelve a
  instalar.

### Hook `pre-commit` (al commitear)

- Corre en cada `git commit`, antes de que se cree el commit.
- **Solo revisa los archivos en stage** (los que entran en ese commit). Un archivo modificado que
  no está en stage no se revisa ni se toca, aunque tenga errores.
- Si un archivo tiene cambios en stage y otros sin stage, se revisa solo la parte en stage; la
  parte sin stage queda como estaba al terminar.
- Sobre los archivos en stage hace, en este orden:

  | Paso                               | Sobre qué archivos                                                                      | Qué hace                                                                                                                      |
  | ---------------------------------- | --------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
  | Formato (Prettier)                 | Todos los que Prettier sabe formatear, salvo los que ignora el repo (`.prettierignore`) | **Corrige** el formato y suma la corrección al mismo commit. No frena el commit por formato                                   |
  | Lint (ESLint), después del formato | Los `.js`, `.mjs`, `.cjs`, `.ts` y `.tsx`                                               | Revisa con las mismas reglas que `yarn lint`. **Frena** el commit con cualquier error **o advertencia**. No corrige nada solo |

- Los archivos que el repo ignora para lint (builds, coverage, el cliente de Prisma generado) no
  producen ninguna advertencia aunque estén en stage.
- El lint de un archivo que importa el paquete compartido (`@web-gastos/shared`) usa la versión
  actual de ese paquete, incluidos los cambios que vienen en el mismo commit: no da errores falsos
  por un paquete compartido viejo o sin compilar.
- Si el lint falla, el commit no se crea y los archivos quedan exactamente como estaban antes de
  `git commit` (incluido el formato: la corrección de Prettier se descarta junto con el intento).
  En la consola se ve la salida de ESLint con cada problema y su archivo, y al final la línea de
  Husky `husky - pre-commit script failed (code <n>)`.
- Si no hay ningún archivo en stage que revisar (por ejemplo, un commit que solo borra archivos),
  el commit sigue sin demoras.
- Tiene que ser rápido: hoy, con uno o dos archivos de código en stage, tarda entre 5 y 7 segundos (la
  mayor parte es ESLint con las reglas que usan tipos).

### Hook `pre-push` (al pushear)

- Corre en cada `git push`, antes de mandar nada al remoto.
- Corre, en este orden, y frena en el primero que falla:
  1. **Tipos** de todo el monorepo: el mismo `yarn typecheck` de siempre (API, web y paquetes).
  2. **Tests que no necesitan Postgres**: los de la web, `@web-gastos/shared` y
     `@web-gastos/api-client`, sin coverage. Los tests de la API **no** corren en el push: quedan
     para la CI y para `yarn test` con la base levantada (ver "Decisiones").
- Funciona con Postgres apagado y sin variables de base de datos.
- Revisa los archivos **como están en la carpeta de trabajo**, no solo lo commiteado: un cambio sin
  commitear que rompe los tipos frena el push, y un error commiteado que está arreglado sin
  commitear no lo frena (lo agarra la CI).
- Si falla, no se pushea nada. En la consola se ve el error de TypeScript o el test que falló, y al
  final la línea de Husky `husky - pre-push script failed (code <n>)`, donde `<n>` es el código
  de salida del chequeo que falló (nunca 0).
- No corre el lint completo, el formato de todo el repo, el build ni el coverage: eso queda para
  la CI (ver "Decisiones").
- Hoy tarda unos 10 segundos (tipos, unos 4; tests, unos 5).

### Saltear los hooks en una emergencia

- `git commit --no-verify` (o `-n`) saltea el `pre-commit`.
- `git push --no-verify` saltea el `pre-push`. **Ojo:** en `git push`, `-n` no es lo mismo: es
  "simular el push" (`--dry-run`) y no pushea nada.
- `HUSKY=0` antes del comando (por ejemplo, `HUSKY=0 git push`) saltea todos los hooks de ese
  comando.
- Saltear un hook no saltea la CI: el PR igual tiene que quedar en verde para mergearse.

### CI y Docker

- La CI de GitHub no instala ni ejecuta los hooks. Sus pasos y su resultado no cambian.
- `yarn install --immutable` en la CI sigue pasando con el `yarn.lock` commiteado.
- `yarn docker:up`, `yarn docker:migrate` y `yarn docker:migrate:new` siguen funcionando: el
  `yarn install` de la imagen de la API no tiene repo de git y saltea los hooks sin fallar.

### Entorno

- Solo herramientas en JavaScript, sin binarios nativos que Smart App Control bloquee en Windows.
- Los hooks corren con el `sh` de Git for Windows (Git Bash), también cuando el commit o el push
  los dispara un editor (por ejemplo, VS Code) o un comando de Claude Code. Necesitan `yarn` en el
  `PATH` (lo deja `corepack enable`, que ya es paso obligatorio del README).

### Permisos

No aplica: no hay espacios, roles ni sesión en juego.

## Qué ve quien programa

No hay pantallas. Esto reemplaza esa sección de la plantilla.

| Situación                                                            | Qué pasa                                                                                                                 |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `git commit` con todo en orden                                       | Se ve el progreso de los pasos de formato y lint, y el commit se crea                                                    |
| `git commit` con un archivo sin formato y el lint en orden           | Prettier corrige el archivo, la corrección entra en el commit y el commit se crea. El archivo queda formateado en la PC  |
| `git commit` con un error o una advertencia de lint                  | El commit no se crea. Salida de ESLint y `husky - pre-commit script failed (code <n>)`. Los archivos quedan como estaban |
| `git commit` con un error de lint en un archivo que no está en stage | No se revisa: el commit se crea                                                                                          |
| `git push` con todo en orden                                         | Corren tipos y tests, y el push sigue                                                                                    |
| `git push` con un error de tipos en cualquier workspace              | No se pushea. Error de TypeScript y `husky - pre-push script failed (code <n>)`                                          |
| `git push` con un test de la web o de los paquetes que falla         | No se pushea. Test que falló y `husky - pre-push script failed (code <n>)`                                               |
| `git push` con un test de la API que falla                           | El push sigue (los tests de la API no corren en el push); la CI queda en rojo                                            |
| `git commit --no-verify` / `git push --no-verify`                    | El hook no corre                                                                                                         |
| Hook disparado desde un programa sin `yarn` en el `PATH`             | El hook falla con `husky - command not found in PATH=...`. Se resuelve como indica el README (sección de los hooks)      |

## Documentación

- `CLAUDE.md` de la raíz y el README explican qué corre cada hook, cuándo frena y cómo saltearlo
  en una emergencia (`--no-verify`, con la advertencia de `-n` en `git push`).
- Un ADR nuevo en `docs/adr/` registra la decisión (Husky + lint-staged) y su porqué, con las
  alternativas descartadas.

## Criterios de aceptación

- [x] (LIS-111) Dado un clon nuevo del repo, cuando se corre `yarn install`, entonces los hooks
      `pre-commit` y `pre-push` quedan activos sin ningún otro paso _(verificación manual)_.
- [x] (LIS-111) Dado un clon existente sin hooks que hace `git pull` de este cambio, cuando corre
      `yarn install`, entonces los hooks quedan activos _(verificación manual)_.
- [x] (LIS-111) Dado un archivo `.ts` en stage sin el formato de Prettier y sin problemas de lint,
      cuando se commitea, entonces el commit se crea con el archivo ya formateado y el archivo
      queda formateado en la PC _(verificación manual)_.
- [x] (LIS-111) Dado un archivo `.md` o `.json` en stage sin el formato de Prettier, cuando se
      commitea, entonces el commit se crea con el archivo ya formateado _(verificación manual)_.
- [x] (LIS-111) Dado un archivo en stage con un error de lint (por ejemplo, `==` en lugar de
      `===`), cuando se commitea, entonces el commit no se crea, se ve el error de ESLint y
      `husky - pre-commit script failed (code <n>)` _(verificación manual)_.
- [x] (LIS-111) Dado un archivo en stage con una advertencia de lint y ningún error (por ejemplo,
      un `console.log`), cuando se commitea, entonces el commit no se crea _(verificación
      manual)_.
- [x] (LIS-111) Dado un archivo en stage sin formato y con un error de lint, cuando se commitea,
      entonces el commit no se crea y el archivo queda como estaba, sin formatear _(verificación
      manual)_.
- [x] (LIS-111) Dado un archivo con un error de lint que no está en stage y otro en orden que sí,
      cuando se commitea, entonces el commit se crea y el archivo con error queda sin tocar
      _(verificación manual)_.
- [x] (LIS-111) Dado un archivo con una parte de los cambios en stage (en orden) y otra parte sin
      stage, cuando se commitea, entonces el commit lleva solo la parte en stage y la otra sigue
      sin stage en la PC _(verificación manual)_.
- [x] (LIS-111) Dado un cambio en stage que suma una exportación al paquete compartido y un
      archivo de la web en stage que la usa, cuando se commitea, entonces el lint no da errores
      por el paquete compartido _(verificación manual)_.
- [x] (LIS-111) Dado un archivo ignorado por ESLint forzado al stage (por ejemplo, con
      `git add -f` de un archivo de `dist/`), cuando se commitea, entonces no aparece la
      advertencia de "archivo ignorado" ni se frena el commit _(verificación manual)_.
- [x] (LIS-111) Dado un error de tipos en la web (por ejemplo, un número donde un componente espera
      un texto), cuando se pushea, entonces el push se frena, se ve el error de TypeScript y
      `husky - pre-push script failed (code <n>)` _(verificación manual)_.
- [x] (LIS-111) Dado un error de tipos en la API, cuando se pushea, entonces el push se frena
      _(verificación manual)_.
- [x] (LIS-111) Dado un test de la web que falla (por ejemplo, un texto de la página de inicio
      cambiado sin actualizar su test), cuando se pushea, entonces el push se frena y se ve el
      test que falló _(verificación manual)_.
- [x] (LIS-111) Dado un test de `@web-gastos/shared` que falla, cuando se pushea, entonces el push
      se frena _(verificación manual)_.
- [x] (LIS-111) Dado Postgres apagado y sin variables de base de datos, cuando se pushea con todo
      en orden, entonces el push sigue _(verificación manual)_.
- [x] (LIS-111) Dado un commit con un error de lint, cuando se commitea con `--no-verify`,
      entonces el commit se crea; y dado un error de tipos, cuando se pushea con `--no-verify`,
      entonces el push sigue _(verificación manual)_.
- [ ] (LIS-111) Dado un PR con este cambio, cuando corre la CI, entonces termina en verde con los
      mismos pasos de antes y sin instalar ni ejecutar los hooks _(verificación manual en GitHub)_.
- [ ] (LIS-111) Dado este cambio, cuando se corren `yarn docker:up` y `yarn docker:migrate`,
      entonces funcionan como antes _(Docker Desktop no estaba activo en esta sesión; se verificó
      a nivel de código que `husky` sale con 0 sin `.git`, que `.dockerignore` excluye `.git` y
      que no se tocó el Dockerfile ni docker-compose.yml, pero falta correrlo de verdad)_.
- [x] (LIS-111) Dados el `CLAUDE.md` de la raíz y el README, cuando se leen, entonces explican qué
      corre cada hook, cuándo frena y cómo saltearlo con `--no-verify` _(verificación manual)_.
- [x] (LIS-111) Dado `docs/adr/`, cuando se lista, entonces hay un ADR aceptado con la decisión de
      los hooks locales, y figura en el índice _(verificación manual)_.

## Fuera de alcance

- Cambiar los chequeos de la CI de GitHub, que sigue siendo la fuente de verdad. A lo sumo se
  agrega lo necesario para que la CI no instale los hooks (ver "Decisiones").
- Correr `yarn test:coverage` completo, el build o los tests contra Postgres en cada push.
- Que ESLint corrija solo (`--fix`) en el commit: el lint solo revisa.
- Validar el mensaje del commit (por ejemplo, que lleve el ID de la HU).
- Hooks en otros momentos de git (`commit-msg`, `post-merge`, `post-checkout`).
- Que el `pre-push` revise exactamente lo que se pushea y no la carpeta de trabajo.

## Dudas abiertas

Sin dudas abiertas.

## Decisiones

- LIS-111: los tests de la API no corren en el `pre-push`; solo los de la web, `shared` y
  `api-client`. La API queda para la CI y para `yarn test` con la base levantada: así el push
  nunca falla por no tener Postgres arriba.
- LIS-111: la CI desactiva los hooks con `HUSKY=0` en el paso que instala dependencias. Husky 9
  no detecta la CI por sí solo; es una línea y no cambia ningún chequeo.
- LIS-111: el `pre-push` no corre el lint completo. Un error de lint en un archivo no tocado, que
  rompe un cambio de tipos en otro, lo agarra la CI; el push queda en unos 10 segundos.
- LIS-111: no se agrega en `CLAUDE.md` una regla de `--no-verify` para los comandos de Claude
  Code: ya no saltean hooks salvo pedido explícito y corren los chequeos completos antes de
  commitear.
