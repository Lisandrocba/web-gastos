# 0002. Prisma como ORM

- Estado: aceptada
- Fecha: 2026-12-21

## Contexto

Necesitamos acceso tipado a PostgreSQL, migraciones versionadas y algo que Better Auth soporte.

## Decisión

Prisma 7 con el generador `prisma-client` (cliente TypeScript generado en
`apps/api/src/generated/prisma`, no versionado) y el driver adapter `@prisma/adapter-pg`.
La URL de la base se configura en `apps/api/prisma.config.ts`.

## Alternativas consideradas

- Drizzle: más cercano a SQL y sin generación de código, pero Prisma tiene un esquema más fácil
  de leer para quien llega nuevo y migraciones más guiadas.

## Consecuencias

- `yarn install` corre `prisma generate` automáticamente.
- Solo los repositories usan Prisma; el resto del código no depende de él.
- En Windows con Smart App Control, el `schema-engine` (binario nativo que usan `migrate` y
  `studio`) puede quedar bloqueado. El cliente en runtime no se ve afectado. Alternativas:
  correr las migraciones desde WSL o un contenedor, o habilitar el binario en Windows.
