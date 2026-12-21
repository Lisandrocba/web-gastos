# web-gastos

Web para llevar los gastos mensuales del hogar, y a futuro de empresas. Espacios compartidos,
carga de gastos por voz o comprobante, alertas y un asistente con IA que recomienda cómo usar el
dinero. React + Fastify + PostgreSQL.

## Empezar

Requisitos: Node 24 y Docker.

```bash
corepack enable
yarn install
cp apps/api/.env.example apps/api/.env   # completar BETTER_AUTH_SECRET
yarn db:up
yarn workspace @web-gastos/api db:migrate
yarn dev                                  # API en http://localhost:3000, docs en /docs
```

Las reglas del proyecto, la estructura y los comandos están en [`CLAUDE.md`](CLAUDE.md).
