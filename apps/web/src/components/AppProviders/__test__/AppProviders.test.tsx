import type { ApiClient } from '@web-gastos/api-client'
import { createApiClient } from '@web-gastos/api-client'
import type { QueryClient } from '@tanstack/react-query'
import { act, render, screen, within } from '@testing-library/react'
import { toast } from 'millo-ui'
import { afterEach, describe, expect, it, vi } from 'vitest'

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

  it('la pantalla de inicio de sesión también queda dentro del tema de millo-ui', async () => {
    renderApp('/login')

    const heading = await screen.findByRole('heading', { level: 1, name: 'Iniciar sesión' })
    const themedAncestor = heading.closest('[data-theme]')

    expect(themedAncestor).not.toBeNull()
    expect(['light', 'dark']).toContain(themedAncestor?.getAttribute('data-theme'))
  })

  it('la página no encontrada también queda dentro del tema de millo-ui', async () => {
    renderApp('/no-existe')

    const heading = await screen.findByRole('heading', { level: 1, name: 'Página no encontrada' })
    const themedAncestor = heading.closest('[data-theme]')

    expect(themedAncestor).not.toBeNull()
    expect(['light', 'dark']).toContain(themedAncestor?.getAttribute('data-theme'))
  })

  describe('con el sistema operativo en modo oscuro', () => {
    // `ThemeSystem theme="system"` resuelve el tema con `matchMedia('(prefers-color-scheme:
    // dark)').matches`. jsdom lo implementa pero siempre devuelve `matches: false` (modo claro),
    // así que para probar el modo oscuro se reemplaza `window.matchMedia` por uno que prefiere
    // oscuro, como lo haría un sistema operativo en ese modo.
    function mockDarkColorScheme() {
      vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => ({
        matches: query === '(prefers-color-scheme: dark)',
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(() => true),
      }))
    }

    afterEach(() => {
      vi.restoreAllMocks()
    })

    it('el layout privado queda en data-theme="dark"', async () => {
      mockDarkColorScheme()

      renderApp('/')

      const heading = await screen.findByRole('heading', { level: 1, name: 'Web Gastos' })
      expect(heading.closest('[data-theme]')).toHaveAttribute('data-theme', 'dark')
    })

    it('una notificación abierta también queda en data-theme="dark"', () => {
      mockDarkColorScheme()

      render(
        <AppProviders apiClient={createTestApiClient()} queryClient={createTestQueryClient()}>
          <p>contenido</p>
        </AppProviders>,
      )
      act(() => {
        toast({ title: 'notificación de prueba' })
      })

      const region = screen.getByRole('region', { name: 'Notificaciones' })

      expect(region).toHaveAttribute('data-theme', 'dark')
    })
  })
})
