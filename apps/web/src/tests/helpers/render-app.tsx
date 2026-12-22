import { createMemoryHistory } from '@tanstack/react-router'
import { render } from '@testing-library/react'

import { App } from '../../app/App.tsx'
import { createQueryClient } from '../../app/query-client.ts'
import { createAppRouter } from '../../app/router.tsx'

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
