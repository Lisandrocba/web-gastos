import type { QueryClient } from '@tanstack/react-query'
import { QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { ThemeSystem } from 'millo-ui'

interface AppProvidersProps {
  queryClient: QueryClient
  children: ReactNode
}

/**
 * Providers transversales de la app: el sistema de temas de millo-ui (tema `system`, sigue al
 * sistema operativo) y el `QueryClient` de TanStack Query. Recibe el cliente por props para que
 * los tests usen el suyo.
 */
export function AppProviders({ queryClient, children }: AppProvidersProps) {
  return (
    <ThemeSystem theme="system">
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </ThemeSystem>
  )
}
