import type { QueryClient } from '@tanstack/react-query'
import { RouterProvider } from '@tanstack/react-router'

import { AppProviders } from './AppProviders.tsx'
import type { AppRouter } from './router.tsx'

interface AppProps {
  queryClient: QueryClient
  router: AppRouter
}

/** Arma la app: providers transversales por fuera, router por dentro. */
export function App({ queryClient, router }: AppProps) {
  return (
    <AppProviders queryClient={queryClient}>
      <RouterProvider router={router} />
    </AppProviders>
  )
}
