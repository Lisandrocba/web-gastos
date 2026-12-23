import type { ApiClient } from '@web-gastos/api-client'
import { useApiClient } from '@web-gastos/api-client'

interface ApiClientProbeProps {
  onClient: (client: ApiClient) => void
}

/** Componente de prueba que expone el cliente HTTP que recibe del provider. */
export function ApiClientProbe({ onClient }: ApiClientProbeProps) {
  onClient(useApiClient())
  return null
}
