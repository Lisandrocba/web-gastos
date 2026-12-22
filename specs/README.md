# Specs

Una spec por funcionalidad (`espacios.md`, `gastos-manuales.md`, `alertas.md`...). Describe
**qué** hace el sistema y por qué, no cómo está programado.

- No hace falta escribirla a mano: el agente planificador de `/implementar-hu-back` (back) o
  `/implementar-hu-front` (front) la crea o la actualiza como **primer paso** de cada HU, a partir de la HU de Linear. Vos la revisás,
  respondés las dudas y das el OK; recién ahí se implementa.
- Es el contrato: el implementador escribe el código contra ella y el tester escribe un test por
  cada criterio de aceptación y cada error.
- Se commitea en el mismo PR que implementa o cambia el comportamiento.
- Cada HU de Linear enlaza a la spec (lo hace el comando con un comentario) y los criterios que
  agrega una HU llevan su ID.
- Estados: `borrador` (esperando OK), `en curso` (aprobada, falta implementar alguna HU) e
  `implementada`.
- Partir de [`_plantilla.md`](_plantilla.md).
