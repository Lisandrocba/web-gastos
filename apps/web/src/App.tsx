import type { ApiClient } from '@web-gastos/api-client'
import type { QueryClient } from '@tanstack/react-query'
import { RouterProvider } from '@tanstack/react-router'

import { AppProviders } from './components/AppProviders/index.ts'
import type { AppRouter } from './routing/index.ts'

interface AppProps {
  apiClient: ApiClient
  queryClient: QueryClient
  router: AppRouter
}

/** Arma la app: providers transversales por fuera, router por dentro. */
export function App({ apiClient, queryClient, router }: AppProps) {
  return (
    <AppProviders apiClient={apiClient} queryClient={queryClient}>
      <RouterProvider router={router} />
    </AppProviders>
  )
}
