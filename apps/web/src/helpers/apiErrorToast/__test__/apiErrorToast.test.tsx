import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { ThemeSystem, Toaster } from 'millo-ui'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { finishToastAnimations } from '../../../mocks/toasts.ts'
import { dismissApiErrorToast, showApiErrorToast } from '../apiErrorToast.ts'
import { REQUEST_ID, ROUTE_NOT_FOUND_ERROR, SERVER_ERROR, TIMEOUT_ERROR } from '../mocks/index.ts'

describe('apiErrorToast', () => {
  beforeEach(() => {
    render(
      <ThemeSystem theme="system">
        <Toaster position="bottom-center" />
      </ThemeSystem>,
    )
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('el título del toast es el mensaje de la tabla de errores', () => {
    act(() => showApiErrorToast({ id: 'health', error: SERVER_ERROR }))

    const alert = screen.getByRole('alert')

    expect(alert).toHaveTextContent(
      'Tuvimos un problema en el servidor. Intentá de nuevo en unos minutos.',
    )
  })

  it('con un timeout muestra el mensaje de tardó demasiado', () => {
    act(() => showApiErrorToast({ id: 'health', error: TIMEOUT_ERROR }))

    const alert = screen.getByRole('alert')

    expect(alert).toHaveTextContent('El servidor tardó demasiado en responder. Intentá de nuevo.')
  })

  it('muestra "Código del error" cuando el error es un 5xx', () => {
    act(() => showApiErrorToast({ id: 'health', error: SERVER_ERROR }))

    const alert = screen.getByRole('alert')

    expect(alert).toHaveTextContent(`Código del error: ${REQUEST_ID}`)
  })

  it('no muestra "Código del error" cuando el error no es un 5xx ni una respuesta inesperada', () => {
    act(() => showApiErrorToast({ id: 'health', error: ROUTE_NOT_FOUND_ERROR }))

    const alert = screen.getByRole('alert')

    expect(alert).not.toHaveTextContent(/Código del error/)
  })

  it('sin onRetry no se muestra el botón "Reintentar"', () => {
    act(() => showApiErrorToast({ id: 'health', error: SERVER_ERROR }))

    expect(screen.queryByRole('button', { name: 'Reintentar' })).not.toBeInTheDocument()
  })

  it('con onRetry, "Reintentar" lo llama y cierra la notificación', () => {
    const onRetry = vi.fn()
    act(() => showApiErrorToast({ id: 'health', error: SERVER_ERROR, onRetry }))

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(onRetry).toHaveBeenCalledTimes(1)
    finishToastAnimations()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('"Cerrar" cierra la notificación', () => {
    act(() => showApiErrorToast({ id: 'health', error: SERVER_ERROR }))

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }))

    finishToastAnimations()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('no se cierra sola con el tiempo: sigue abierta después de más de 5 segundos', async () => {
    vi.useFakeTimers()
    act(() => showApiErrorToast({ id: 'health', error: SERVER_ERROR }))

    await vi.advanceTimersByTimeAsync(6000)

    expect(screen.getByRole('alert')).toBeInTheDocument()
    vi.useRealTimers()
  })

  it('reusar el id actualiza la notificación en el lugar en vez de abrir otra', () => {
    act(() => showApiErrorToast({ id: 'health', error: SERVER_ERROR }))

    act(() => showApiErrorToast({ id: 'health', error: ROUTE_NOT_FOUND_ERROR }))

    const alerts = screen.getAllByRole('alert')
    expect(alerts).toHaveLength(1)
    expect(alerts[0]).toHaveTextContent('No encontramos lo que buscabas.')
  })

  it('una a la vez: con un id distinto, la nueva notificación reemplaza a la anterior', () => {
    act(() => showApiErrorToast({ id: 'health', error: SERVER_ERROR }))

    act(() => showApiErrorToast({ id: 'otro-pedido', error: ROUTE_NOT_FOUND_ERROR }))
    finishToastAnimations()

    const alerts = screen.getAllByRole('alert')
    expect(alerts).toHaveLength(1)
    expect(alerts[0]).toHaveTextContent('No encontramos lo que buscabas.')
  })

  it('dismissApiErrorToast(id) cierra esa notificación', () => {
    act(() => showApiErrorToast({ id: 'health', error: SERVER_ERROR }))

    act(() => dismissApiErrorToast('health'))

    finishToastAnimations()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('dismissApiErrorToast() sin id cierra la notificación que está abierta', () => {
    act(() => showApiErrorToast({ id: 'health', error: SERVER_ERROR }))

    act(() => dismissApiErrorToast())

    finishToastAnimations()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('se anuncia a los lectores de pantalla dentro de la región "Notificaciones"', () => {
    act(() => showApiErrorToast({ id: 'health', error: SERVER_ERROR }))

    const region = screen.getByRole('region', { name: 'Notificaciones' })

    expect(within(region).getByRole('alert')).toBeInTheDocument()
  })
})
