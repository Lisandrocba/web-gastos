/**
 * `vite/client` tipa `import.meta.env` como `any`: acá se agregan las variables propias de la
 * app para que `VITE_API_URL` quede tipada donde se usa (ver `specs/base-del-front.md`,
 * "Conexión con la API").
 */
interface ImportMetaEnv {
  readonly VITE_API_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
