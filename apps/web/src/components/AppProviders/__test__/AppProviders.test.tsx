import type { QueryClient } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { renderApp } from '../../../mocks/index.ts'
import { createQueryClient } from '../../../utils/createQueryClient/index.ts'
import { AppProviders } from '../AppProviders.tsx'
import { QueryClientProbe } from '../mocks/index.ts'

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
