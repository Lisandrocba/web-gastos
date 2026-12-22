import '@testing-library/jest-dom/vitest'

import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// Vitest no activa los globals de Testing Library: hay que limpiar el DOM después de cada test.
afterEach(cleanup)
