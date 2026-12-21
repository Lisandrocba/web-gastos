# Espacios

> Estado: borrador
> HUs: LIS-8 (tabla `spaces`)

## Objetivo

Un espacio agrupa los gastos de un hogar o de una empresa. Cada usuario puede tener varios
espacios e invitar a otras personas con un rol. Esta spec se completa con la HU de espacios; por
ahora solo describe el modelo de datos que deja LIS-8.

## Reglas de negocio

- Un espacio es de tipo **hogar** (`HOME`) o **empresa** (`BUSINESS`) (`SPACE_TYPES` en
  `@web-gastos/shared`).
- Cada espacio tiene una moneda (código ISO 4217). Si no se indica, es `ARS`
  (`DEFAULT_CURRENCY`).
- El nombre y el tipo son obligatorios.
- Los montos que se carguen en un espacio se guardan como enteros en centavos.
- Roles previstos (`MEMBER_ROLES`): `OWNER` gestiona el espacio y sus miembros, `EDITOR` carga y
  edita gastos, `VIEWER` solo lee. Se implementan en la HU de espacios.

## Criterios de aceptación

- [ ] Dado un entorno con las migraciones aplicadas, cuando se consulta la base, entonces existe
      la tabla `spaces`.
- [ ] Dado un espacio creado sin moneda, cuando se lee, entonces su moneda es `ARS` y tiene fecha
      de creación.
- [ ] Dado un tipo de espacio que no es `HOME` ni `BUSINESS`, cuando se intenta guardar, entonces
      la base lo rechaza.

## API

Sin endpoints todavía. Se definen en la HU de espacios.

| Método | Ruta | Rol mínimo | Descripción |
| ------ | ---- | ---------- | ----------- |

## Modelo de datos

Tabla `spaces` (modelo `Space`):

| Columna      | Tipo              | Notas                               |
| ------------ | ----------------- | ----------------------------------- |
| `id`         | texto (UUID)      | Generado al crear.                  |
| `name`       | texto             | Obligatorio.                        |
| `type`       | enum `space_type` | `HOME` o `BUSINESS`.                |
| `currency`   | `char(3)`         | Código ISO 4217, `ARS` por defecto. |
| `created_at` | timestamp         | Fecha de creación, la pone la base. |

Todavía no se relaciona con usuarios: la membresía (quién pertenece a cada espacio y con qué rol)
se agrega en la HU de espacios.

## Fuera de alcance

- Crear, editar, listar o borrar espacios desde la API (HU de espacios).
- Miembros, invitaciones y roles (HU de espacios).
- Fecha de última modificación (`updated_at`): llega con la edición de espacios.

## Decisiones

- LIS-8: `type` es un enum de Postgres (`space_type`) con los mismos valores que `SPACE_TYPES` de
  shared (`HOME`, `BUSINESS`). Un test verifica que coinciden. La HU decía `household|business`;
  se usan los valores que ya estaban en shared.
- LIS-8: `spaces` todavía no tiene relaciones (ni miembros ni `owner_id`). La membresía se define
  en la HU de espacios.
- LIS-8: columnas de las tablas del dominio en snake_case (`created_at`).
- LIS-8: el comportamiento de la tabla se prueba contra una base de test real
  (`web_gastos_test`), ver [ADR 0009](../docs/adr/0009-base-de-test-para-integracion.md).
