import type { ApiClient } from '@web-gastos/api-client'
import { createApiClient } from '@web-gastos/api-client'
import type { QueryClient } from '@tanstack/react-query'
import { act, render, screen, within } from '@testing-library/react'
import { toast } from 'millo-ui'
import { describe, expect, it } from 'vitest'

import { renderApp } from '../../../mocks/index.ts'
import { createQueryClient } from '../../../utils/createQueryClient/index.ts'
import { AppProviders } from '../AppProviders.tsx'
import { ApiClientProbe, QueryClientProbe } from '../mocks/index.ts'

// No se espera ningún pedido en estos tests: un `fetch` que nunca se debería llamar lo deja claro.
const neverCalledFetch: typeof fetch = () => Promise.reject(new Error('fetch no debería llamarse'))

function createTestApiClient() {
  return createApiClient({ baseUrl: '', fetch: neverCalledFetch })
}

// Ningún test de este archivo dispara una sesión vencida ni un error de la API: no hace falta reaccionar.
function doNothing() {
  return undefined
}

function createTestQueryClient() {
  return createQueryClient({
    onSessionExpired: doNothing,
    onApiError: doNothing,
    onApiErrorResolved: doNothing,
  })
}

describe('AppProviders', () => {
  it('renderiza el contenido dentro del tema de millo-ui', () => {
    render(
      <AppProviders apiClient={createTestApiClient()} queryClient={createTestQueryClient()}>
        <p>contenido</p>
      </AppProviders>,
    )

    const themedAncestor = screen.getByText('contenido').closest('[data-theme]')

    expect(themedAncestor).not.toBeNull()
    expect(['light', 'dark']).toContain(themedAncestor?.getAttribute('data-theme'))
  })

  it('da el mismo cliente de TanStack Query a cualquier componente de adentro', () => {
    const queryClient = createTestQueryClient()
    let receivedClient: QueryClient | undefined

    render(
      <AppProviders apiClient={createTestApiClient()} queryClient={queryClient}>
        <QueryClientProbe
          onClient={(client) => {
            receivedClient = client
          }}
        />
      </AppProviders>,
    )

    expect(receivedClient).toBe(queryClient)
  })

  it('da el mismo cliente HTTP a cualquier componente de adentro', () => {
    const apiClient = createTestApiClient()
    let receivedClient: ApiClient | undefined

    render(
      <AppProviders apiClient={apiClient} queryClient={createTestQueryClient()}>
        <ApiClientProbe
          onClient={(client) => {
            receivedClient = client
          }}
        />
      </AppProviders>,
    )

    expect(receivedClient).toBe(apiClient)
  })

  it('la página de inicio también queda dentro del tema de millo-ui', async () => {
    renderApp('/')

    const heading = await screen.findByRole('heading', { level: 1, name: 'Web Gastos' })
    const themedAncestor = heading.closest('[data-theme]')

    expect(themedAncestor).not.toBeNull()
    expect(['light', 'dark']).toContain(themedAncestor?.getAttribute('data-theme'))
  })

  it('monta el Toaster dentro del tema: la región "Notificaciones" tiene un data-theme resuelto', () => {
    render(
      <AppProviders apiClient={createTestApiClient()} queryClient={createTestQueryClient()}>
        <p>contenido</p>
      </AppProviders>,
    )

    act(() => {
      toast({ title: 'notificación de prueba' })
    })
    const region = screen.getByRole('region', { name: 'Notificaciones' })

    expect(within(region).getByText('notificación de prueba')).toBeInTheDocument()
    expect(['light', 'dark']).toContain(region.getAttribute('data-theme'))
  })
})
