import { describe, expect, it } from 'vitest'

import { escapeHtml } from '../../shared/utils/html.utils.ts'

describe('escapeHtml', () => {
  it('escapa &, <, >, " y \'', () => {
    expect(escapeHtml(`<b>Ana</b> & "Co" 'x'`)).toBe(
      '&lt;b&gt;Ana&lt;/b&gt; &amp; &quot;Co&quot; &#39;x&#39;',
    )
  })

  it('deja igual un texto sin caracteres especiales', () => {
    expect(escapeHtml('Ana Pérez')).toBe('Ana Pérez')
  })

  it('deja igual una cadena vacía', () => {
    expect(escapeHtml('')).toBe('')
  })
})
