/** Textos de la app en español (Argentina), agrupados por página o componente. */
export const ES = {
  homePage: {
    title: 'Web Gastos',
    welcome: 'La app web está lista para empezar a construir pantallas.',
    exampleAmountTitle: 'Monto de ejemplo',
    apiStatusTitle: 'Estado de la API',
    apiStatusLoading: 'Consultando el estado de la API',
    apiStatusOk: 'La API y la base de datos están funcionando.',
    apiStatusError: 'No pudimos consultar el estado de la API.',
    retry: 'Reintentar',
  },
  loginPage: {
    title: 'Iniciar sesión',
    underConstruction: 'La pantalla para iniciar sesión todavía está en construcción.',
  },
  privateLayout: {
    brand: 'Web Gastos',
    mainNavLabel: 'Menú principal',
    generalSection: 'General',
    home: 'Inicio',
    menu: 'Menú',
    notifications: 'Notificaciones',
    spaceSelectLabel: 'Espacio',
    spaceSelectPlaceholder: 'Elegí una opción',
  },
  publicLayout: {
    brand: 'Web Gastos',
    headline: 'Los gastos de tu hogar, claros y en un solo lugar.',
    subheadline:
      'Cargá tus movimientos, armá presupuestos y compartí el espacio con quienes viven con vos.',
    availableTitle: 'Dinero disponible',
    expensesTitle: 'Gastos',
    copyright: (year: number) => `© ${year} Web Gastos`,
  },
  notFoundPage: {
    title: 'Página no encontrada',
    description: 'La dirección que abriste no existe.',
    backToHome: 'Volver al inicio',
  },
  apiErrorToast: {
    retry: 'Reintentar',
    requestId: (requestId: string) => `Código del error: ${requestId}`,
  },
  /**
   * Mensaje de cada error de la API según la tabla "Mensajes de error" de
   * `specs/base-del-front.md`. Nunca se muestra el mensaje que manda la API.
   */
  apiErrors: {
    network: 'No pudimos conectarnos con el servidor. Revisá tu conexión e intentá de nuevo.',
    timeout: 'El servidor tardó demasiado en responder. Intentá de nuevo.',
    invalidResponse:
      'Recibimos una respuesta inesperada del servidor. Intentá de nuevo en unos minutos.',
    unexpected: 'Ocurrió un error inesperado. Intentá de nuevo.',
    otherClientError: 'No pudimos completar el pedido. Intentá de nuevo.',
    serverError: 'Tuvimos un problema en el servidor. Intentá de nuevo en unos minutos.',
    // Códigos de negocio: cada HU suma su fila cuando una pantalla los muestre.
    byCode: {
      VALIDATION_ERROR: 'Algunos datos no son válidos. Revisalos e intentá de nuevo.',
    },
    byStatus: {
      400: 'No pudimos procesar el pedido. Revisá los datos e intentá de nuevo.',
      401: 'Tenés que iniciar sesión para continuar.',
      403: 'No tenés permiso para hacer esto.',
      404: 'No encontramos lo que buscabas.',
      409: 'Los datos cambiaron mientras tanto. Actualizá la página e intentá de nuevo.',
    },
  },
} as const
