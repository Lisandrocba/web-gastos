// Qué corre el hook pre-commit sobre los archivos en stage (ver docs/adr/0015-chequeos-locales-con-husky.md).

const LINTED_FILES = '*.{js,mjs,cjs,ts,tsx}'

// ESLint usa reglas con tipos y los imports de @web-gastos/shared se resuelven contra su dist:
// sin compilarlo antes, un clon nuevo o un cambio en shared en el mismo commit dan errores falsos.
const buildShared = () => 'yarn workspace @web-gastos/shared build'

const format = 'prettier --write --ignore-unknown'
// --no-warn-ignored: con --max-warnings 0, un archivo ignorado por ESLint (dist, generated)
// forzado al stage haría fallar el commit por la advertencia "File ignored".
const lint = 'eslint --max-warnings 0 --no-warn-ignored'

export default {
  // En serie: primero el build de shared, después formato y lint, sobre los mismos archivos.
  [LINTED_FILES]: [buildShared, format, lint],
  // Los demás archivos solo se formatean. El glob negado evita que dos tareas toquen el mismo
  // archivo.
  [`!(${LINTED_FILES})`]: format,
}
