import fp from 'fastify-plugin'

import type { PrismaClient } from '../config/database.ts'

interface PrismaPluginOptions {
  prisma: PrismaClient
}

/** Deja el cliente de Prisma disponible como `app.prisma` y lo cierra cuando se apaga el server. */
export const prismaPlugin = fp<PrismaPluginOptions>(
  async (app, { prisma }) => {
    app.decorate('prisma', prisma)

    app.addHook('onClose', async () => {
      await prisma.$disconnect()
    })
  },
  { name: 'prisma' },
)
