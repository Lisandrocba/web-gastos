/**
 * `$ 412.350,00` con el espacio duro (U+00A0) que devuelve `Intl.NumberFormat('es-AR', ...)`
 * para los 41235000 centavos de `SAMPLE_AVAILABLE` / `SAMPLE_EXPENSES`
 * (`apps/web/src/components/PublicLayout/constants/index.ts`), como lo pide
 * `specs/layout-base.md`.
 */
export const SAMPLE_AMOUNT_FORMATTED = '$ 412.350,00'
