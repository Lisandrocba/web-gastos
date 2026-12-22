import { readFileSync } from 'node:fs'
// `URL` global en el entorno jsdom de los tests es la de jsdom, no la de Node: resuelve mal las
// rutas `file:`. Por eso se importa la de `node:url` explícitamente.
import { URL as NodeURL, fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const indexHtmlPath = fileURLToPath(new NodeURL('../../../index.html', import.meta.url))
const indexHtml = readFileSync(indexHtmlPath, 'utf8')

describe('index.html', () => {
  it('el documento está en español de Argentina', () => {
    expect(indexHtml).toContain('<html lang="es-AR">')
  })

  it('el título de la pestaña es "Web Gastos"', () => {
    expect(indexHtml).toContain('<title>Web Gastos</title>')
  })
})
