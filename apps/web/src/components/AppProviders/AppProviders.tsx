import type { ApiClient } from '@web-gastos/api-client'
import { ApiClientProvider } from '@web-gastos/api-client'
import type { QueryClient } from '@tanstack/react-query'
import { QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { ThemeSystem, Toaster } from 'millo-ui'

interface AppProvidersProps {
  apiClient: ApiClient
  queryClient: QueryClient
  children: ReactNode
}

/**
 * Providers transversales de la app: el sistema de temas de millo-ui (tema `system`, sigue al
 * sistema operativo), el cliente HTTP único, el `QueryClient` de TanStack Query y el `Toaster`
 * donde aparecen las notificaciones de error (ver `specs/base-del-front.md`, "Notificaciones de
 * error"). Reciben sus instancias por props para que los tests usen las suyas.
 */
export function AppProviders({ apiClient, queryClient, children }: AppProvidersProps) {
  return (
    <ThemeSystem theme="system">
      <Toaster position="bottom-center" />
      <ApiClientProvider client={apiClient}>
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      </ApiClientProvider>
    </ThemeSystem>
  )
}
