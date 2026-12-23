import { toast } from 'millo-ui'

import { ES } from '../../translation/ES.ts'
import { describeApiError } from '../../utils/describeApiError/index.ts'
import { UNTIL_CLOSED } from './constants/index.ts'

interface ShowApiErrorToastOptions {
  /** Reusar el id de una notificación abierta la actualiza en el lugar en vez de abrir otra. */
  id: string
  error: unknown
  /** Sin esta prop no se muestra el botón "Reintentar". */
  onRetry?: () => void
}

function buildDescription(requestIdToShow: string | null): string | undefined {
  if (requestIdToShow === null) return undefined
  return ES.apiErrorToast.requestId(requestIdToShow)
}

/**
 * Muestra el error de la API en la notificación flotante (ver `specs/base-del-front.md`,
 * "Notificaciones de error"): traduce el error con `describeApiError`, queda abierta hasta que la
 * cierren (`duration: Infinity`) y suma el botón "Reintentar" solo cuando se puede reintentar.
 */
export function showApiErrorToast({ id, error, onRetry }: ShowApiErrorToastOptions): void {
  const { message, requestIdToShow } = describeApiError(error)

  toast({
    id,
    variant: 'danger',
    title: message,
    description: buildDescription(requestIdToShow),
    action: onRetry ? ES.apiErrorToast.retry : undefined,
    onAction: onRetry,
    duration: UNTIL_CLOSED,
  })
}

/** Cierra la notificación de error con ese id, o la que esté abierta si no se pasa ninguno. */
export function dismissApiErrorToast(id?: string): void {
  toast.dismiss(id)
}
