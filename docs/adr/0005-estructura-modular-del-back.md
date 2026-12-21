# 0005. Estructura modular del back

- Estado: aceptada
- Fecha: 2026-12-21

## Contexto

Queremos que cualquier persona encuentre rápido dónde va cada cosa y que el código sea fácil de
testear.

## Decisión

Una carpeta por dominio en `src/modules/` con capas fijas (routes, controller, service,
repository, schema, types, index). Cada capa es una función fábrica que recibe sus dependencias;
el `index.ts` del módulo las arma. La infraestructura transversal va en `src/plugins/`.
Los tests viven en `src/tests/`, espejando la estructura. El detalle está en el `CLAUDE.md`.

## Alternativas consideradas

- Clases con inyección de dependencias (contenedor DI): más ceremonia para el tamaño del proyecto.
- Carpetas por tipo técnico (`controllers/`, `services/`): dispersa el código de un mismo dominio.

## Consecuencias

- Los services no conocen Fastify: se testean con dobles simples.
- `health` es el módulo de referencia para crear los demás.
