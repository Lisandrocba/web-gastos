import type { ReactNode } from 'react'
import { createContext, useContext } from 'react'

import type { ApiClient } from './api-client.ts'

const ApiClientContext = createContext<ApiClient | null>(null)

interface ApiClientProviderProps {
  client: ApiClient
  children: ReactNode
}

/** Da el cliente HTTP a toda la app por contexto: cualquier componente lo pide sin crear el suyo. */
export function ApiClientProvider({ client, children }: ApiClientProviderProps) {
  return <ApiClientContext.Provider value={client}>{children}</ApiClientContext.Provider>
}

export function useApiClient(): ApiClient {
  const client = useContext(ApiClientContext)
  if (!client) {
    throw new Error('useApiClient se usó fuera de un ApiClientProvider')
  }
  return client
}
