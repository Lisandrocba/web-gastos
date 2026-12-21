# 0007. Docker para el entorno local y las migraciones

- Estado: aceptada
- Fecha: 2026-12-21

## Contexto

Hace falta PostgreSQL para desarrollar y probar la API. Además, en Windows con Smart App Control
el motor de migraciones de Prisma (`schema-engine`, binario nativo) queda bloqueado, así que
`prisma migrate` no corre en la PC (ver [0002](0002-prisma-como-orm.md)).

## Decisión

Un `docker-compose.yml` en la raíz con tres servicios: `postgres` (siempre), `api` (perfil `api`,
la API en modo desarrollo) y `prisma` (perfil `tools`, la CLI de Prisma en Linux con
`apps/api/prisma` montado para que las migraciones nuevas queden en el repo). La imagen de la API
sale de `apps/api/Dockerfile`, que también tiene un target `production`.

## Alternativas consideradas

- WSL: funciona, pero obliga a cada persona a tener Node y Yarn instalados dentro de WSL.
- Habilitar el binario en Windows: depende de la configuración de seguridad de cada PC.

## Consecuencias

- Docker Desktop es requisito para desarrollar.
- Las migraciones se crean y aplican con `yarn docker:migrate:new <nombre>` y
  `yarn docker:migrate`. En una PC sin bloqueo sigue funcionando
  `yarn workspace @web-gastos/api db:migrate`.
- Si cambian las dependencias o el esquema, la imagen se reconstruye sola (los scripts usan
  `--build`); la primera vez tarda unos minutos.
- La API en contenedor no recarga al guardar: para el día a día conviene `yarn db:up` + `yarn dev`.
