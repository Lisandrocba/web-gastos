# Montos

> Estado: en curso
> HUs: LIS-11 (esquema compartido de montos), LIS-12 (la web importa el esquema)

## Objetivo

Todos los montos del sistema (gastos, totales, presupuestos) se validan igual en el front y en el
back, para que un monto con decimales o una moneda mal escrita no llegue nunca a la base. Esta
spec define el **esquema de montos** compartido; cada funcionalidad que maneje plata lo usa y,
si hace falta, le suma sus propias reglas (por ejemplo, que un gasto no puede ser cero).

## Reglas de negocio

- Un monto es un par `{ amountCents, currency }`.
- `amountCents` es un **número entero de centavos**: `150000` son $1.500,00.
  - No admite decimales (`1500.5` se rechaza): los decimales se convierten a centavos antes de
    validar, con la conversión de unidades a centavos que ya existe en shared.
  - No admite texto aunque parezca un número (`"150000"` se rechaza), ni `null`, `NaN` ni
    infinito.
  - No admite negativos. El cero es válido en el esquema base; cada funcionalidad endurece lo que
    necesite (por ejemplo, gastos exigirá un monto mayor a cero).
  - No supera el máximo entero seguro de JavaScript, 9.007.199.254.740.991 centavos.
- `currency` es un código de moneda con formato ISO 4217: exactamente **3 letras mayúsculas**
  (`ARS`, `USD`). Minúsculas (`ars`), longitudes distintas de 3 (`AR`, `ARSS`), vacío o con
  números se rechazan. No se corrige ni se pasa a mayúsculas: se rechaza.
  - Se valida solo el formato, sin lista cerrada: un código bien formado que no existe (`XYZ`)
    pasa. Qué monedas puede elegir un espacio lo define la HU de espacios.
- Los dos campos son obligatorios.
- Los campos y los mensajes de error son los mismos para el front y para el back. Mensajes:
  - Monto no entero o de otro tipo: "El monto tiene que ser un número entero de centavos".
  - Monto negativo: "El monto no puede ser negativo".
  - Moneda inválida: "La moneda tiene que ser un código ISO 4217 de 3 letras en mayúsculas (ej.
    ARS)".
- El esquema vive en el paquete compartido y lo usan el back y el front. Mientras el front no
  exista, lo usa la API.
- Las partes del esquema se pueden usar por separado: el monto solo (un gasto no lleva moneda
  propia, usa la del espacio) y la moneda sola (la moneda de un espacio).
- En la API, un request que no cumple el esquema responde `400 VALIDATION_ERROR` con el detalle
  del campo que falló, igual que cualquier otra validación.
- En la documentación de la API (`/docs`), `amountCents` figura como entero, con descripción y
  ejemplo en centavos (`150000`), y `currency` con ejemplo `ARS`.
- No hay permisos por rol: es una regla de validación, no una operación sobre un espacio.

## Criterios de aceptación

- [x] (LIS-11) Dado un monto `{ amountCents: 150000, currency: "ARS" }`, cuando se valida con el
      esquema de montos, entonces es válido y conserva los mismos valores.
- [x] (LIS-11) Dado `amountCents: 0`, cuando se valida, entonces es válido.
- [x] (LIS-11) Dado `amountCents: 1500.5`, cuando se valida, entonces se rechaza con el mensaje
      "El monto tiene que ser un número entero de centavos".
- [x] (LIS-11) Dado `amountCents: "150000"` (texto), cuando se valida, entonces se rechaza.
- [x] (LIS-11) Dado `amountCents` `NaN` o infinito, cuando se valida, entonces se rechaza.
- [x] (LIS-11) Dado `amountCents: -100`, cuando se valida, entonces se rechaza con el mensaje "El
      monto no puede ser negativo".
- [x] (LIS-11) Dado un `amountCents` mayor a 9.007.199.254.740.991, cuando se valida, entonces se
      rechaza.
- [x] (LIS-11) Dada una moneda `ars`, `AR`, `ARSS`, `A1S` o vacía, cuando se valida, entonces se
      rechaza con el mensaje de moneda inválida.
- [x] (LIS-11) Dado un monto sin `amountCents` o sin `currency`, cuando se valida, entonces se
      rechaza.
- [x] (LIS-11) Dado el monto solo (sin moneda) y la moneda sola, cuando se validan por separado,
      entonces aplican las mismas reglas que dentro del par.
- [x] (LIS-11) Dado un endpoint de la API que valida su body con el esquema de montos, cuando
      recibe `amountCents: 1500.5`, entonces responde `400 VALIDATION_ERROR` y el detalle señala
      el campo `amountCents`.
- [x] (LIS-11) Dado un endpoint de la API que usa el esquema de montos, cuando se consulta
      `/docs/json`, entonces `amountCents` figura como `integer` con ejemplo `150000` y `currency`
      con ejemplo `ARS`.
- [ ] (Pendiente: primera HU con un formulario de montos) Dado un formulario del front que carga un monto,
      cuando se valida, entonces usa el mismo esquema de montos del paquete compartido y muestra
      los mismos mensajes.

## API

Sin endpoints nuevos. El esquema lo van a usar los endpoints de gastos y espacios.

| Método | Ruta | Rol mínimo | Request | Respuesta exitosa |
| ------ | ---- | ---------- | ------- | ----------------- |

### Errores

Cualquier endpoint que valide un monto con este esquema:

| Endpoint              | Status | Code               | Cuándo                                           |
| --------------------- | ------ | ------------------ | ------------------------------------------------ |
| Cualquiera que lo use | 400    | `VALIDATION_ERROR` | `amountCents` o `currency` no cumplen las reglas |

## Modelo de datos

Sin cambios en la base. Referencia para las tablas que guarden montos:

| Campo         | Tipo                  | Restricciones                               |
| ------------- | --------------------- | ------------------------------------------- |
| `amountCents` | entero (centavos)     | Obligatorio, ≥ 0, ≤ 9.007.199.254.740.991   |
| `currency`    | texto de 3 caracteres | Obligatorio, 3 letras mayúsculas (ISO 4217) |

La moneda vive en el espacio (ver [espacios](espacios.md)); los gastos guardan solo
`amountCents`. Con este máximo, una columna `integer` de Postgres no alcanza: el tipo de la
columna (`bigint`) y su ADR se deciden en la HU de gastos, que es donde aparece la primera.

## Fuera de alcance

- Usar el esquema en endpoints de negocio (llega con las HUs de espacios y gastos).
- Usarlo en un formulario del front: `apps/web` existe desde LIS-12 y ya importa el esquema (ver
  [base del front](base-del-front.md)), pero todavía no tiene formularios. El criterio queda
  pendiente para la primera HU con un formulario de montos.
- Lista cerrada de monedas (HU de espacios).
- Tipo de columna para guardar montos (HU de gastos).
- Conversión entre monedas y cotizaciones.
- Reglas propias de cada funcionalidad (por ejemplo, "un gasto no puede ser cero").

## Dudas abiertas

Ninguna.

## Decisiones

- LIS-11: los montos son enteros en la unidad menor de la moneda, con la escala implícita por
  moneda y sin guardar una escala por monto (ver
  [ADR 0010](../docs/adr/0010-montos-como-enteros-en-unidades-menores.md)).
- LIS-11: no se agregan montos a ninguna tabla en esta HU.
- LIS-11: el esquema se exporta desde `@web-gastos/shared` y la API lo usa (test de ruta con 400
  y contrato en OpenAPI). El criterio de la HU "se usa desde web" queda pendiente para la HU que
  inicialice `apps/web`; hasta entonces esta spec no pasa a `implementada`.
- LIS-11: `amountCents` acepta enteros ≥ 0, con el cero incluido. Cada funcionalidad endurece lo
  suyo: gastos exigirá un monto mayor a cero.
- LIS-11: el máximo es el entero seguro de JavaScript (9.007.199.254.740.991 centavos). La columna
  `bigint` y su ADR se deciden en la HU de gastos.
- LIS-11: `currency` valida solo el formato ISO 4217 (3 letras mayúsculas), sin lista cerrada.
  Qué monedas acepta un espacio se decide en la HU de espacios.
- LIS-12: `apps/web` importa el esquema desde `@web-gastos/shared` y lo prueba con los mismos
  mensajes (ver [base del front](base-del-front.md)), pero no tiene formularios: el criterio del
  formulario sigue pendiente para la primera HU que cargue montos desde el front.
