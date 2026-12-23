import { pendingResponse } from '@web-gastos/api-client/testing'
import { act, fireEvent, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { finishToastAnimations, renderApp } from '../../../mocks/index.ts'
import {
  EXAMPLE_AMOUNT_FORMATTED,
  REQUEST_ID,
  degradedFetch,
  healthOkThenServerErrorFetch,
  invalidJsonFetch,
  missingDatabaseFieldFetch,
  networkFailureFetch,
  routeNotFoundFetch,
  serverErrorFetch,
  serverErrorThenOkFetch,
  serverErrorThenRetryOkFetch,
  serverErrorWithoutBodyFetch,
  unauthorizedFetch,
  wrongCredentialsFetch,
} from '../mocks/index.ts'

describe('HomePage', () => {
  it('muestra el título "Web Gastos" como encabezado principal', async () => {
    renderApp('/')

    const heading = await screen.findByRole('heading', { level: 1, name: 'Web Gastos' })

    expect(heading).toBeInTheDocument()
  })

  it('muestra el texto de bienvenida', async () => {
    renderApp('/')

    const text = await screen.findByText(
      'La app web está lista para empezar a construir pantallas.',
    )

    expect(text).toBeInTheDocument()
  })

  it('muestra la tarjeta "Monto de ejemplo" con el monto formateado con el paquete compartido', async () => {
    renderApp('/')

    const card = await screen.findByRole('article', { name: 'Monto de ejemplo' })

    // `toHaveTextContent` normaliza el espacio duro a uno común: se compara el texto crudo para
    // no perder la diferencia entre un espacio normal y el espacio duro (U+00A0) de es-AR.
    expect(card.textContent).toContain(EXAMPLE_AMOUNT_FORMATTED)
  })

  describe('tarjeta "Estado de la API"', () => {
    it('mientras consulta el estado de la API (incluidos los reintentos) muestra el indicador de carga', async () => {
      renderApp('/', { fetch: pendingResponse })

      const spinner = await screen.findByRole('status', { name: 'Consultando el estado de la API' })

      expect(spinner).toBeInTheDocument()
    })

    it('cuando la API responde 200 muestra que la API y la base de datos están funcionando', async () => {
      renderApp('/')

      const text = await screen.findByText('La API y la base de datos están funcionando.')

      expect(text).toBeInTheDocument()
    })

    it('ante un 500 con x-request-id en los 3 intentos, la tarjeta muestra su error y la notificación el mensaje de 5xx con el código', async () => {
      const fetchMock = vi.fn(serverErrorFetch())
      renderApp('/', { fetch: fetchMock })

      const cardErrorText = await screen.findByText('No pudimos consultar el estado de la API.')
      const card = cardErrorText.closest('article')!
      expect(within(card).getByRole('button', { name: 'Reintentar' })).toBeInTheDocument()

      // Se espera el mensaje puntual (y no "cualquier alerta") para no quedarse con una
      // notificación todavía vieja mientras esta consulta termina sus propios reintentos.
      const alertMessage = await screen.findByText(
        'Tuvimos un problema en el servidor. Intentá de nuevo en unos minutos.',
      )
      const alert = alertMessage.closest('[role="alert"]')!
      expect(alert).toHaveTextContent(`Código del error: ${REQUEST_ID}`)
      expect(fetchMock).toHaveBeenCalledTimes(3)
    })

    it('ante un 503 (base caída) en los 3 intentos, muestra la alerta con el mensaje de 5xx', async () => {
      renderApp('/', { fetch: degradedFetch() })

      await screen.findByText(
        'Tuvimos un problema en el servidor. Intentá de nuevo en unos minutos.',
      )
    })

    it('ante un 500 sin cuerpo JSON en los 3 intentos, muestra la alerta con el mensaje de 5xx', async () => {
      renderApp('/', { fetch: serverErrorWithoutBodyFetch() })

      await screen.findByText(
        'Tuvimos un problema en el servidor. Intentá de nuevo en unos minutos.',
      )
    })

    it('ante una falla de red en los 3 intentos, muestra el mensaje de no pudimos conectarnos sin código del error', async () => {
      const fetchMock = vi.fn(networkFailureFetch())
      renderApp('/', { fetch: fetchMock })

      const alertMessage = await screen.findByText(
        'No pudimos conectarnos con el servidor. Revisá tu conexión e intentá de nuevo.',
      )

      expect(alertMessage.closest('[role="alert"]')).not.toHaveTextContent(/Código del error/)
      expect(fetchMock).toHaveBeenCalledTimes(3)
    })

    it('ante una respuesta 200 que no es JSON, muestra el mensaje de respuesta inesperada, el código del error y hace un solo pedido', async () => {
      const fetchMock = vi.fn(invalidJsonFetch())
      renderApp('/', { fetch: fetchMock })

      const alertMessage = await screen.findByText(
        'Recibimos una respuesta inesperada del servidor. Intentá de nuevo en unos minutos.',
      )
      const alert = alertMessage.closest('[role="alert"]')!
      expect(alert).toHaveTextContent(`Código del error: ${REQUEST_ID}`)
      expect(fetchMock).toHaveBeenCalledTimes(1)
    })

    it('ante una respuesta 200 sin el campo database, muestra el mensaje de respuesta inesperada', async () => {
      renderApp('/', { fetch: missingDatabaseFieldFetch() })

      await screen.findByText(
        'Recibimos una respuesta inesperada del servidor. Intentá de nuevo en unos minutos.',
      )
    })

    it('ante un 404 ROUTE_NOT_FOUND, muestra "No encontramos lo que buscabas" sin el mensaje técnico, sin código y con un solo pedido', async () => {
      const fetchMock = vi.fn(routeNotFoundFetch())
      renderApp('/', { fetch: fetchMock })

      const alertMessage = await screen.findByText('No encontramos lo que buscabas.')
      const alert = alertMessage.closest('[role="alert"]')!
      expect(alert).not.toHaveTextContent('No existe la ruta')
      expect(fetchMock).toHaveBeenCalledTimes(1)
    })

    it('con error, la página mantiene su estructura y no hay ninguna alerta dentro de su contenido (solo el toast)', async () => {
      renderApp('/', { fetch: serverErrorFetch() })

      await screen.findByText('No pudimos consultar el estado de la API.')
      const heading = screen.getByRole('heading', { level: 1, name: 'Web Gastos' })
      const pageRoot = heading.parentElement!

      expect(
        screen.getByText('La app web está lista para empezar a construir pantallas.'),
      ).toBeInTheDocument()
      expect(screen.getByRole('article', { name: 'Monto de ejemplo' })).toBeInTheDocument()
      // El detalle del error vive en el toast (montado en document.body), nunca dentro del
      // contenido de la página.
      expect(within(pageRoot).queryByRole('alert')).not.toBeInTheDocument()
      expect(screen.getAllByRole('alert')).toHaveLength(1)
    })

    it('si el primer intento responde 500 y el segundo 200, termina mostrando que funciona sin que aparezca la alerta', async () => {
      renderApp('/', { fetch: serverErrorThenOkFetch() })

      const text = await screen.findByText('La API y la base de datos están funcionando.')

      expect(text).toBeInTheDocument()
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('al tocar "Reintentar" de la tarjeta, si la API ya responde 200, se ve el indicador de carga, después funcionando y se cierra el toast', async () => {
      renderApp('/', { fetch: serverErrorThenRetryOkFetch() })
      const cardErrorText = await screen.findByText('No pudimos consultar el estado de la API.')
      const card = cardErrorText.closest('article')!
      const retryButton = within(card).getByRole('button', { name: 'Reintentar' })

      fireEvent.click(retryButton)

      const spinner = await screen.findByRole('status', { name: 'Consultando el estado de la API' })
      expect(spinner).toBeInTheDocument()

      await screen.findByText('La API y la base de datos están funcionando.')
      finishToastAnimations()
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('al tocar "Reintentar" del toast, si la API ya responde 200, el toast se cierra, se ve el indicador de carga y después funcionando', async () => {
      renderApp('/', { fetch: serverErrorThenRetryOkFetch() })
      const alertMessage = await screen.findByText(
        'Tuvimos un problema en el servidor. Intentá de nuevo en unos minutos.',
      )
      const alert = alertMessage.closest<HTMLElement>('[role="alert"]')!
      const retryButton = within(alert).getByRole('button', { name: 'Reintentar' })

      fireEvent.click(retryButton)

      finishToastAnimations()
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      const spinner = await screen.findByRole('status', { name: 'Consultando el estado de la API' })
      expect(spinner).toBeInTheDocument()

      await screen.findByText('La API y la base de datos están funcionando.')
    })

    it('si una consulta en segundo plano vuelve a fallar, la notificación de error aparece de nuevo', async () => {
      const { queryClient } = renderApp('/', { fetch: healthOkThenServerErrorFetch() })
      await screen.findByText('La API y la base de datos están funcionando.')
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()

      await act(async () => {
        await queryClient.refetchQueries({ queryKey: ['health'] })
      })

      await screen.findByText(
        'Tuvimos un problema en el servidor. Intentá de nuevo en unos minutos.',
      )
      await screen.findByText('No pudimos consultar el estado de la API.')
    })
  })

  describe('sesión vencida', () => {
    it('ante un 401 UNAUTHORIZED, lleva a /login, hace un solo pedido y deja la caché vacía', async () => {
      const fetchMock = vi.fn(unauthorizedFetch())
      const { queryClient } = renderApp('/', { fetch: fetchMock })

      const heading = await screen.findByRole('heading', { level: 1, name: 'Iniciar sesión' })

      expect(heading).toBeInTheDocument()
      expect(fetchMock).toHaveBeenCalledTimes(1)
      expect(queryClient.getQueryCache().getAll()).toHaveLength(0)
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('ante un 401 con otro código, se queda en / y muestra el mensaje de tenés que iniciar sesión', async () => {
      renderApp('/', { fetch: wrongCredentialsFetch() })

      await screen.findByText('Tenés que iniciar sesión para continuar.')

      expect(
        screen.queryByRole('heading', { level: 1, name: 'Iniciar sesión' }),
      ).not.toBeInTheDocument()
    })
  })
})
