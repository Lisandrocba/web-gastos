// @vitest-environment jsdom
import { renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'

import { createApiClient } from '../api-client.ts'
import { ApiClientProvider, useApiClient } from '../api-client-context.tsx'

describe('useApiClient', () => {
  it('devuelve el cliente que dio el ApiClientProvider', () => {
    const client = createApiClient({ baseUrl: '' })
    function wrapper({ children }: { children: ReactNode }) {
      return <ApiClientProvider client={client}>{children}</ApiClientProvider>
    }

    const { result } = renderHook(() => useApiClient(), { wrapper })

    expect(result.current).toBe(client)
  })

  it('lanza un error si se usa fuera de un ApiClientProvider', () => {
    expect(() => renderHook(() => useApiClient())).toThrow('ApiClientProvider')
  })
})
