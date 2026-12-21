import { existsSync } from 'node:fs'

import { buildApp } from './app.ts'
import { parseEnv } from './config/env.ts'

if (existsSync('.env')) {
  process.loadEnvFile('.env')
}

const env = parseEnv(process.env)
const app = await buildApp({ env })

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    app.log.info(`Recibí ${signal}, cerrando el servidor`)
    void app.close()
  })
}

try {
  await app.listen({ host: env.HOST, port: env.PORT })
} catch (error) {
  app.log.error(error)
  process.exit(1)
}
