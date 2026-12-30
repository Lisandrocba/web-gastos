import { Circle, House } from 'lucide-react'
import { describe, expect, it } from 'vitest'

import { TEST_NAV_SECTIONS } from '../../../mocks/index.ts'
import { findActiveNavItem } from '../findActiveNavItem.ts'

describe('findActiveNavItem', () => {
  it('devuelve el ítem "Inicio" para la ruta /', () => {
    const activeItem = findActiveNavItem(TEST_NAV_SECTIONS, '/')

    expect(activeItem).toEqual({ label: 'Inicio', to: '/', icon: House })
  })

  it('sigue buscando en la sección siguiente cuando el ítem no está en la primera', () => {
    const activeItem = findActiveNavItem(TEST_NAV_SECTIONS, '/otra')

    expect(activeItem).toEqual({ label: 'Otra', to: '/otra', icon: Circle })
  })

  it('devuelve undefined para una ruta que no está en ninguna sección del menú', () => {
    const activeItem = findActiveNavItem(TEST_NAV_SECTIONS, '/no-existe-en-el-menu')

    expect(activeItem).toBeUndefined()
  })

  it('no hace match por prefijo: /otra-cosa no activa el ítem de /otra', () => {
    const activeItem = findActiveNavItem(TEST_NAV_SECTIONS, '/otra-cosa')

    expect(activeItem).toBeUndefined()
  })

  it('devuelve undefined si no hay secciones', () => {
    const activeItem = findActiveNavItem([], '/')

    expect(activeItem).toBeUndefined()
  })
})
