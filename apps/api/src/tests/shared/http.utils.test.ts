import { describe, expect, it } from 'vitest'

import { toWebHeaders } from '../../shared/utils/http.utils.ts'

describe('toWebHeaders', () => {
  it('copia los headers simples y los que vienen repetidos', () => {
    const headers = toWebHeaders({
      host: 'localhost',
      'set-cookie': ['a=1', 'b=2'],
      'x-vacio': undefined,
    })

    expect(headers.get('host')).toBe('localhost')
    expect(headers.getSetCookie()).toEqual(['a=1', 'b=2'])
    expect(headers.has('x-vacio')).toBe(false)
  })
})
