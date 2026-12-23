import type { Mutation, Query } from '@tanstack/react-query'
import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { isSessionExpiredError, shouldRetryQuery } from '@web-gastos/api-client'

/**
 * Reporte de un error de la API que terminó de reintentar (consulta) o que falló (acción), para
 * que quien arma el `QueryClient` lo muestre (ver `specs/base-del-front.md`, "Notificaciones de
 * error"). `retry` solo viene en las consultas: las acciones no se repiten solas.
 */
export interface ApiErrorReport {
  id: string
  error: unknown
  retry?: () => void
}

interface CreateQueryClientOptions {
  /**
   * Se llama ante un 401 `UNAUTHORIZED` (sesión vencida), en una consulta o en una acción, para
   * que la app lleve a la persona a `/login` (ver `specs/base-del-front.md`, "Sesión vencida").
   */
  onSessionExpired: () => void
  /** Se llama ante cualquier otro error de la API, para mostrar la notificación. */
  onApiError: (report: ApiErrorReport) => void
  /** Se llama cuando una consulta que había fallado vuelve a responder bien, para cerrar su notificación. */
  onApiErrorResolved: (id: string) => void
  /** Solo para los tests: evita esperar los 1 y 2 segundos reales entre reintentos. */
  retryDelay?: number
}

/**
 * Crea el `QueryClient` de la app: reintenta las consultas según `shouldRetryQuery` (las
 * mutations usan el default de TanStack, sin reintentos), avisa cada error de la API (menos la
 * sesión vencida, que lleva a `/login` y descarta todos los datos en memoria) y avisa cuando una
 * consulta que había fallado se resuelve. Es una función (y no un singleton) para que cada test
 * tenga su propio cliente.
 */
export function createQueryClient({
  onSessionExpired,
  onApiError,
  onApiErrorResolved,
  retryDelay,
}: CreateQueryClientOptions): QueryClient {
  function handleSessionExpired() {
    onSessionExpired()
    queryClient.clear()
  }

  function handleQueryError(error: unknown, query: Query<unknown, unknown, unknown>) {
    if (isSessionExpiredError(error)) {
      handleSessionExpired()
      return
    }
    onApiError({
      id: query.queryHash,
      error,
      retry: () => void queryClient.refetchQueries({ queryKey: query.queryKey, exact: true }),
    })
  }

  function handleMutationError(
    error: unknown,
    _variables: unknown,
    _context: unknown,
    mutation: Mutation<unknown, unknown, unknown>,
  ) {
    if (isSessionExpiredError(error)) {
      handleSessionExpired()
      return
    }
    onApiError({ id: `mutation-${mutation.mutationId}`, error })
  }

  const queryClient = new QueryClient({
    queryCache: new QueryCache({
      onError: handleQueryError,
      onSuccess: (_data, query) => onApiErrorResolved(query.queryHash),
    }),
    mutationCache: new MutationCache({ onError: handleMutationError }),
    defaultOptions: {
      queries: {
        retry: shouldRetryQuery,
        ...(retryDelay === undefined ? {} : { retryDelay }),
      },
    },
  })

  return queryClient
}
