// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'

import { createApiClient } from '../api-client.ts'
import { ApiClientProvider } from '../api-client-context.tsx'
import { fetchHealth, useHealth } from '../health.queries.ts'
import { createFetchMock, jsonResponse } from '../testing/index.ts'

const HEALTH_OK_BODY = { status: 'ok', database: 'up' } as const

function createWrapper(client: ReturnType<typeof createApiClient>) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <ApiClientProvider client={client}>
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      </ApiClientProvider>
    )
  }
}

describe('fetchHealth', () => {
  it('pide el estado de la API y devuelve los datos validados', async () => {
    const client = createApiClient({
      baseUrl: '',
      fetch: createFetchMock(() => jsonResponse(200, HEALTH_OK_BODY)),
    })

    const result = await fetchHealth(client)

    expect(result).toEqual(HEALTH_OK_BODY)
  })
})

describe('useHealth', () => {
  it('devuelve el estado de la API cuando responde 200', async () => {
    const client = createApiClient({
      baseUrl: '',
      fetch: createFetchMock(() => jsonResponse(200, HEALTH_OK_BODY)),
    })

    const { result } = renderHook(() => useHealth(), { wrapper: createWrapper(client) })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual(HEALTH_OK_BODY)
  })

  it('queda en error con el ApiError cuando la API responde 500', async () => {
    const client = createApiClient({
      baseUrl: '',
      fetch: createFetchMock(() =>
        jsonResponse(500, { error: { code: 'INTERNAL_SERVER_ERROR', message: 'boom' } }),
      ),
    })

    const { result } = renderHook(() => useHealth(), { wrapper: createWrapper(client) })

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error).toMatchObject({
      kind: 'http',
      status: 500,
      code: 'INTERNAL_SERVER_ERROR',
    })
  })
})
