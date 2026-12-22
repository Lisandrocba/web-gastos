# 0010. Montos como enteros en unidades menores

- Estado: aceptada
- Fecha: 2026-12-22

## Contexto

La app suma, resta y compara montos todo el tiempo (gastos, totales, presupuestos). Con `number`
de punto flotante, `0.1 + 0.2` no da `0.3`, y un total de gastos puede terminar con un centavo de
más o de menos. Hay que decidir cómo se representa un monto en la base, en la API y en el front
antes de que aparezca la primera tabla que los guarde (gastos). LIS-11 suma el esquema compartido
de montos (`moneySchema` en `@web-gastos/shared`), que fija ese contrato.

## Decisión

- Un monto es un **entero en la unidad menor de su moneda** (centavos para `ARS` y `USD`):
  `amountCents: 150050` son $1.500,50. Así se guarda, se valida, viaja por la API y se opera.
- La escala **no se guarda por monto**: es implícita, la da la moneda. Hoy todas las monedas
  previstas tienen 2 decimales y la escala es la constante `CENTS_PER_UNIT = 100` de
  `packages/shared/src/money.ts`.
- Los decimales existen solo en los bordes: al entrar (lo que escribe el usuario se convierte a
  centavos con `toCents` antes de validar) y al mostrar (`formatMoney`). `moneySchema` rechaza
  cualquier `amountCents` que no sea entero.

## Alternativas consideradas

- **Valor + escala por monto** (`{ value: 150050, scale: 2 }`): sirve para monedas con distintos
  decimales o para cifras con más precisión que el centavo, pero obliga a normalizar antes de cada
  suma y a comparar dos campos. Hoy no hay ningún caso que lo necesite.
- **Decimal en la base (`numeric`) y en JS (`decimal.js` o similar)**: precisión exacta, pero suma
  una dependencia y un tipo que no es `number` en todo el código, y JSON no tiene decimales
  exactos, así que la API igual tendría que mandarlos como texto.
- **`number` con decimales (`1500.5`)**: el más simple, pero arrastra los errores de redondeo del
  punto flotante a los totales.

## Consecuencias

- Toda cuenta con montos es aritmética de enteros: sin errores de redondeo en sumas y totales.
- Las conversiones a unidades y el formato pasan solo por `toCents`, `fromCents` y `formatMoney`.
  Nadie divide ni multiplica por 100 a mano.
- `toCents` recibe un `number`, y `1.005 * 100` da `100.49999…`: el front tiene que convertir el
  texto del input directo a centavos (parte entera y decimales por separado), sin pasar antes por
  `number`.
- Repartir un monto (por ejemplo, entre miembros de un espacio) puede no dar exacto: el centavo
  que sobra se asigna explícitamente a alguien, no se redondea.
- Si aparece una moneda con otra cantidad de decimales (JPY 0, KWD 3), la escala se deduce de la
  moneda (`Intl.NumberFormat` ya la conoce), `amountCents` pasa a llamarse algo como
  `amountMinor` y las funciones de `money.ts` reciben la moneda. Ese cambio se escribe en un ADR
  nuevo que reemplace a este.
- Cotizaciones, porcentajes o precios unitarios, si llegan, no son montos: van con su propio tipo.
- Con el máximo entero seguro de JS como tope, una columna `integer` de Postgres no alcanza: el
  tipo de la columna (`bigint`) se decide en la HU de gastos.
