/** Caracteres que hay que escapar para meter un texto dinámico dentro de HTML. */
const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}

/**
 * Escapa `& < > " '` para que un texto dinámico (por ejemplo, el nombre de un usuario) se vea
 * como texto dentro de HTML y no se interprete como una etiqueta o un atributo.
 */
export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char] ?? char)
}
