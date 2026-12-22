import type { QueryClient } from '@tanstack/react-query'
import { useQueryClient } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { AppProviders } from '../../app/AppProviders.tsx'
import { createQueryClient } from '../../app/query-client.ts'
import { renderApp } from '../helpers/render-app.tsx'

/** Componente de prueba que expone el `QueryClient` que recibe del provider. */
function QueryClientProbe({ onClient }: { onClient: (client: QueryClient) => void }) {
  onClient(useQueryClient())
  return null
}

describe('AppProviders', () => {
  it('renderiza el contenido dentro del tema de millo-ui', () => {
    render(
      <AppProviders queryClient={createQueryClient()}>
        <p>contenido</p>
      </AppProviders>,
    )

    const themedAncestor = screen.getByText('contenido').closest('[data-theme]')

    expect(themedAncestor).not.toBeNull()
    expect(['light', 'dark']).toContain(themedAncestor?.getAttribute('data-theme'))
  })

  it('da el mismo cliente de TanStack Query a cualquier componente de adentro', () => {
    const queryClient = createQueryClient()
    let receivedClient: QueryClient | undefined

    render(
      <AppProviders queryClient={queryClient}>
        <QueryClientProbe
          onClient={(client) => {
            receivedClient = client
          }}
        />
      </AppProviders>,
    )

    expect(receivedClient).toBe(queryClient)
  })

  it('la página de inicio también queda dentro del tema de millo-ui', async () => {
    renderApp('/')

    const heading = await screen.findByRole('heading', { level: 1, name: 'Web Gastos' })
    const themedAncestor = heading.closest('[data-theme]')

    expect(themedAncestor).not.toBeNull()
    expect(['light', 'dark']).toContain(themedAncestor?.getAttribute('data-theme'))
  })
})
