import type { ApiClient } from '@web-gastos/api-client'
import { createApiClient } from '@web-gastos/api-client'
import { createFetchMock, jsonResponse } from '@web-gastos/api-client/testing'
import { createMemoryHistory } from '@tanstack/react-router'
import { render } from '@testing-library/react'

import { App } from '../App.tsx'
import { ROUTE_PATHS } from '../constants/index.ts'
import { dismissApiErrorToast, showApiErrorToast } from '../helpers/apiErrorToast/index.ts'
import { createAppRouter } from '../routing/index.ts'
import { createQueryClient } from '../utils/createQueryClient/index.ts'

const DEFAULT_HEALTH_BODY = { status: 'ok', database: 'up' } as const

interface RenderAppOptions {
  /** `fetch` falso para el cliente HTTP. Por defecto responde que la API está funcionando. */
  fetch?: typeof fetch
}

/**
 * Renderiza la app completa (router en memoria, cliente HTTP y `QueryClient` propios) en la ruta
 * indicada. Pensado para los tests de páginas, que navegan la app como lo haría la persona
 * usuaria. El `QueryClient` no espera entre reintentos (los tests simulan directamente el
 * resultado final) y, ante una sesión vencida, navega a `/login` igual que `index.tsx`.
 */
export function renderApp(path = '/', { fetch }: RenderAppOptions = {}) {
  const apiClient: ApiClient = createApiClient({
    baseUrl: '',
    fetch: fetch ?? createFetchMock(() => jsonResponse(200, DEFAULT_HEALTH_BODY)),
  })
  const router = createAppRouter({ history: createMemoryHistory({ initialEntries: [path] }) })
  const queryClient = createQueryClient({
    retryDelay: 0,
    onSessionExpired: () => {
      dismissApiErrorToast()
      void router.navigate({ to: ROUTE_PATHS.login })
    },
    onApiError: ({ id, error, retry }) => {
      showApiErrorToast({ id, error, onRetry: retry })
    },
    onApiErrorResolved: dismissApiErrorToast,
  })

  return {
    ...render(<App apiClient={apiClient} queryClient={queryClient} router={router} />),
    router,
    queryClient,
    apiClient,
  }
}
