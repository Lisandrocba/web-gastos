import '@testing-library/jest-dom/vitest'

import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

import { installDialogPolyfill } from './dialog.ts'
import { resetToasts } from './toasts.ts'

installDialogPolyfill()

// Vitest no activa los globals de Testing Library: hay que limpiar el DOM después de cada test.
afterEach(cleanup)
// Vitest corre los `afterEach` en orden inverso al de registro: este se registra después para
// correr antes que `cleanup`, porque necesita el Toaster todavía montado.
afterEach(resetToasts)
