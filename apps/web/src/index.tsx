import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-500.css'
import '@fontsource/inter/latin-600.css'
import '@fontsource/roboto/latin-400.css'
import '@fontsource/roboto/latin-700.css'
import 'millo-ui/style.css'
import './index.css'
import './no-existe.css'

import { createApiClient } from '@web-gastos/api-client'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { App } from './App.tsx'
import { ROUTE_PATHS } from './constants/index.ts'
import { dismissApiErrorToast, showApiErrorToast } from './helpers/apiErrorToast/index.ts'
import { createAppRouter } from './routing/index.ts'
import { createQueryClient } from './utils/createQueryClient/index.ts'

const ROOT_ELEMENT_ID = 'root'

const rootElement = document.getElementById(ROOT_ELEMENT_ID)
if (!rootElement) {
  throw new Error(`No se encontró el elemento #${ROOT_ELEMENT_ID} en index.html`)
}

// Vacía o sin definir = mismo origen (rutas relativas), ver specs/base-del-front.md.
const apiClient = createApiClient({ baseUrl: import.meta.env.VITE_API_URL ?? '' })
const router = createAppRouter()
const queryClient = createQueryClient({
  onSessionExpired: () => {
    dismissApiErrorToast()
    void router.navigate({ to: ROUTE_PATHS.login })
  },
  onApiError: ({ id, error, retry }) => {
    showApiErrorToast({ id, error, onRetry: retry })
  },
  onApiErrorResolved: dismissApiErrorToast,
})

createRoot(rootElement).render(
  <StrictMode>
    <App apiClient={apiClient} queryClient={queryClient} router={router} />
  </StrictMode>,
)
