import { QueryClient } from '@tanstack/react-query'

/**
 * Crea el `QueryClient` de la app, con las opciones por defecto de la librería. Reintentos y
 * manejo de errores se configuran en LIS-13, cuando haya llamadas reales a la API.
 * Es una función (y no un singleton exportado) para que cada test tenga su propio cliente.
 */
export function createQueryClient(): QueryClient {
  return new QueryClient()
}
