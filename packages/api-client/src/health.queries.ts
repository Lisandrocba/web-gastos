import { healthResponseSchema } from '@web-gastos/shared'
import type { HealthStatus } from '@web-gastos/shared'
import type { UseQueryResult } from '@tanstack/react-query'
import { useQuery } from '@tanstack/react-query'

import { API_PREFIX } from './api-client.ts'
import type { ApiClient } from './api-client.ts'
import { useApiClient } from './api-client-context.tsx'

export const HEALTH_PATH = `${API_PREFIX}/health`
export const healthQueryKey = ['health'] as const

/** Pide el estado de la API. Separada de `useHealth` para poder probarla sin React. */
export function fetchHealth(client: ApiClient, signal?: AbortSignal): Promise<HealthStatus> {
  return client.request({ path: HEALTH_PATH, schema: healthResponseSchema, signal })
}

/**
 * Estado de la API y de la base (`GET /api/health`). Los reintentos y qué pasa ante una sesión
 * vencida son del `QueryClient` de la app, no de este hook.
 */
export function useHealth(): UseQueryResult<HealthStatus, Error> {
  const client = useApiClient()

  return useQuery({
    queryKey: healthQueryKey,
    queryFn: ({ signal }) => fetchHealth(client, signal),
  })
}
