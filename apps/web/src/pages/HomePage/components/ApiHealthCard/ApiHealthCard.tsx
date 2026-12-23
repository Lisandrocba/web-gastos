import { useHealth } from '@web-gastos/api-client'
import { Card, CardFooter, Spinner } from 'millo-ui'

import { ES } from '../../../../translation/ES.ts'

/**
 * Tarjeta "Estado de la API" del inicio: cargando (incluidos los reintentos automáticos y el
 * "Reintentar" manual), con datos o, ante cualquier error, su propio "Reintentar" (ver
 * `specs/base-del-front.md`, pantalla `/`). El detalle del error se muestra solo en la
 * notificación flotante, no en la tarjeta.
 */
export function ApiHealthCard() {
  const health = useHealth()

  if (health.isPending || (health.isError && health.isFetching)) {
    return (
      <Card
        title={ES.homePage.apiStatusTitle}
        description={<Spinner aria-label={ES.homePage.apiStatusLoading} />}
      />
    )
  }

  if (health.isError) {
    return (
      <Card
        title={ES.homePage.apiStatusTitle}
        description={ES.homePage.apiStatusError}
        footer={
          <CardFooter
            variant="cta"
            action={ES.homePage.retry}
            onAction={() => void health.refetch()}
          />
        }
      />
    )
  }

  return <Card title={ES.homePage.apiStatusTitle} description={ES.homePage.apiStatusOk} />
}
