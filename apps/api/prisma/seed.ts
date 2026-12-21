// Semilla de datos para desarrollo, pensada para correr con `yarn db:seed` (que ejecuta
// `prisma db seed`, configurado en `prisma.config.ts`). Por ahora no carga nada: ninguna HU pidió
// todavía datos de ejemplo.
//
// Cuando se agregue algo acá:
// - Tiene que ser idempotente (poder correr varias veces sin duplicar filas, con `upsert`).
// - No abrir conexión a la base (ni importar el cliente de Prisma) hasta que haya algo que
//   insertar.
