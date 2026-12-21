# 0004. Validación de requests con Zod

- Estado: aceptada
- Fecha: 2026-12-21

## Contexto

Fastify valida con JSON Schema. Escribir JSON Schema a mano y además los tipos de TypeScript
duplica trabajo y se desincroniza.

## Decisión

Schemas con Zod 4 y `fastify-type-provider-zod`: un solo schema valida la request, serializa la
respuesta, tipa el handler y genera la documentación OpenAPI. Las variables de entorno también
se validan con Zod al arrancar.

## Alternativas consideradas

- TypeBox: más rápido y nativo de JSON Schema, pero menos legible y no se puede compartir tan
  naturalmente con formularios del front.

## Consecuencias

- Los schemas que necesite el front se pueden mover a `packages/shared`.
- Los errores de validación salen como `400 VALIDATION_ERROR` con el detalle de cada campo.
