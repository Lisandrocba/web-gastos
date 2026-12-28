# 0015. Chequeos locales antes de commit y push con Husky

- Estado: aceptada
- Fecha: 2026-12-28

## Contexto

Los errores de formato, lint, tipos y tests recién aparecían en la CI de GitHub (LIS-10 / LIS-15),
después de pushear. LIS-111 pide que lleguen antes, en la PC de quien programa, con dos hooks de
git: uno rápido al commitear y otro un poco más completo al pushear. En Windows, Smart App Control
bloquea binarios nativos sin firmar, así que la herramienta tiene que ser JavaScript puro.

## Decisión

- **Husky 9** instala los hooks versionados en `.husky/` con el `postinstall` de la raíz
  (`"postinstall": "husky"`), no con `prepare`: Yarn 4 no corre `prepare` al instalar. El efecto
  para quien programa es el mismo, `yarn install` y listo.
- **`pre-commit`** corre `yarn lint-staged` (config en `lint-staged.config.js`), que sobre los
  archivos en stage hace, en serie: compilar `@web-gastos/shared` (para que ESLint no dé errores
  falsos contra un `dist` viejo o inexistente), `prettier --write --ignore-unknown` y
  `eslint --max-warnings 0 --no-warn-ignored`. lint-staged solo pasa lo que está en stage, oculta
  la parte sin stage de un archivo parcial y revierte todo si alguna tarea falla.
- **`pre-push`** corre, en este orden, `yarn typecheck` y un script nuevo, `yarn test:no-db`
  (tests de la web, `shared` y `api-client`, sin coverage). Los tests de la API no corren en el
  push: quedan para la CI y para `yarn test` con Postgres levantado, así el push nunca falla por
  no tener la base arriba.
- La CI desactiva la instalación de los hooks con `HUSKY=0` en el paso que corre
  `yarn install --immutable`: Husky 9 ya no detecta la CI por sí solo (sacó la dependencia
  `is-ci`). Ningún otro paso de la CI cambia: sigue siendo la fuente de verdad, y los hooks se
  pueden saltear con `--no-verify` (o `HUSKY=0`) sin que eso saltee la CI.
- Sin cambios en el Dockerfile ni en `docker-compose.yml`: la imagen de la API no copia `.git`, así
  que `husky` sale con `0` sin instalar nada (".git can't be found") y `yarn install` no falla.

## Alternativas consideradas

- **lefthook**: más rápido, pero es un binario nativo en Go; Smart App Control lo bloquearía en
  Windows.
- **simple-git-hooks**: JavaScript puro, pero no filtra archivos en stage ni maneja los
  parcialmente en stage; habría que sumar lint-staged igual, con una configuración aparte de la
  instalación de los hooks.
- **Hooks propios en `.githooks/` + `git config core.hooksPath` en el `postinstall`**: sin
  dependencia nueva, pero falla en la imagen de Docker (no tiene `git` ni `.git`) salvo manejarlo a
  mano, y habría que reimplementar el manejo de archivos parciales que ya resuelve lint-staged.
- **nano-staged**: alternativa más chica a lint-staged, pero menos madura con archivos
  parcialmente en stage.
- **`eslint --fix` en el commit**: descartado porque corregiría código sin que quien programa lo
  revise antes de confirmarlo.

## Consecuencias

- Un commit con uno o dos archivos tarda entre 5 y 7 segundos; un push, unos 10 (tipos y tests sin
  base). Los dos se pueden saltear con `--no-verify` en una emergencia, o con `HUSKY=0` para todos
  los hooks de un comando.
- El `pre-push` revisa la carpeta de trabajo, no exactamente lo que se pushea: un cambio sin
  commitear que rompe los tipos frena el push igual, y un error ya commiteado pero arreglado sin
  commitear no lo frena (lo agarra la CI).
- Quien commitea o pushea desde un editor (o un comando de Claude Code) necesita `yarn` en el
  `PATH` del proceso que dispara el hook; si no, Husky avisa "command not found in PATH=...".
- Un error de lint en un archivo que no se tocó en el commit (por ejemplo, un cambio de tipos en
  otro archivo que lo rompe) no lo frena ningún hook: recién aparece en la CI, porque el
  `pre-commit` solo revisa el stage y el `pre-push` no corre el lint completo.
