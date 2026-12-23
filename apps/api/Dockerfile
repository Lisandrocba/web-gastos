# syntax=docker/dockerfile:1
# Imagen de la API. Se construye desde la raíz del repo (necesita el monorepo completo):
#   docker build -f apps/api/Dockerfile --target <dev|production> .
#
# Targets:
#   dev         todas las dependencias y el código fuente. La usa docker-compose para la API
#               en desarrollo y para correr la CLI de Prisma.
#   production  solo el build y las dependencias de runtime.

FROM node:24-slim AS base
# Prisma necesita OpenSSL para conectarse a PostgreSQL.
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl \
  && apt-get clean
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable
WORKDIR /app

# Dependencias primero, para que Docker cachee esta capa mientras no cambie el lockfile.
FROM base AS deps
COPY package.json yarn.lock .yarnrc.yml ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/prisma.config.ts apps/api/
COPY apps/api/prisma apps/api/prisma
# El yarn.lock ya tiene los workspaces de la web y del cliente HTTP (LIS-12 y LIS-13): sin sus
# package.json acá, `--immutable` falla porque Yarn no puede confirmar que el lock sigue
# representando todos los workspaces. Esta imagen es solo de la API: ninguno de los dos se
# construye ni se sirve desde acá.
COPY apps/web/package.json apps/web/
COPY packages/api-client/package.json packages/api-client/
RUN yarn install --immutable

FROM deps AS dev
COPY tsconfig.base.json ./
COPY packages/shared packages/shared
COPY apps/api apps/api
RUN yarn workspace @web-gastos/shared build && yarn workspace @web-gastos/api db:generate
ENV NODE_ENV=development
EXPOSE 3000
WORKDIR /app/apps/api
CMD ["yarn", "tsx", "src/server.ts"]

# No se usa el `build` de la raíz (que ahora también compila la web): esta imagen es solo de
# la API y acá no está el código fuente de `apps/web`. `shared` ya se compiló en la etapa `dev`.
FROM dev AS build
RUN yarn workspace @web-gastos/api build

FROM base AS production
ENV NODE_ENV=production
COPY --from=build /app/package.json /app/yarn.lock /app/.yarnrc.yml ./
COPY --from=build /app/packages/shared/package.json packages/shared/
COPY --from=build /app/packages/shared/dist packages/shared/dist
COPY --from=build /app/apps/api/package.json apps/api/
COPY --from=build /app/apps/api/dist apps/api/dist
# El `postinstall` (prisma generate) ya corrió en el build y su resultado está en dist. Se quita
# porque acá no está la CLI de Prisma (es dependencia de desarrollo).
RUN npm pkg delete scripts.postinstall --prefix apps/api \
  && YARN_ENABLE_SCRIPTS=false yarn workspaces focus --production @web-gastos/api
USER node
EXPOSE 3000
WORKDIR /app/apps/api
CMD ["node", "dist/server.js"]
