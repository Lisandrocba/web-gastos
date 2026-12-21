import { existsSync } from 'node:fs'

import { defineConfig } from 'prisma/config'

if (existsSync('.env')) {
  process.loadEnvFile('.env')
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    // `prisma generate` no necesita base de datos, por eso no exigimos la variable acá.
    // Los comandos que sí se conectan (migrate, studio) fallan con un error claro si falta.
    url: process.env.DATABASE_URL ?? '',
  },
})
