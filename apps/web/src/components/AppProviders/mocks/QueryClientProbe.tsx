import type { QueryClient } from '@tanstack/react-query'
import { useQueryClient } from '@tanstack/react-query'

interface QueryClientProbeProps {
  onClient: (client: QueryClient) => void
}

/** Componente de prueba que expone el `QueryClient` que recibe del provider. */
export function QueryClientProbe({ onClient }: QueryClientProbeProps) {
  onClient(useQueryClient())
  return null
}
