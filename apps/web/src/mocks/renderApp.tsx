import { createMemoryHistory } from '@tanstack/react-router'
import { render } from '@testing-library/react'

import { App } from '../App.tsx'
import { createAppRouter } from '../routing/index.ts'
import { createQueryClient } from '../utils/createQueryClient/index.ts'

/**
 * Renderiza la app completa (router en memoria + `QueryClient` propio) en la ruta indicada.
 * Pensado para los tests de páginas, que navegan la app como lo haría la persona usuaria.
 */
export function renderApp(path = '/') {
  const queryClient = createQueryClient()
  const router = createAppRouter({ history: createMemoryHistory({ initialEntries: [path] }) })

  return {
    ...render(<App queryClient={queryClient} router={router} />),
    router,
    queryClient,
  }
}
