import { Circle, House } from 'lucide-react'

import type { NavSection } from '../constants/index.ts'

/**
 * Secciones de prueba para `findActiveNavItem`: dos secciones con un ítem cada una, para
 * ejercitar que la función sigue buscando en la sección siguiente cuando no encuentra el ítem en
 * la primera. No se usan en `MainNav` (que arma su propio `nav` desde el `NAV_SECTIONS` real):
 * ver el test de `MainNav` para por qué usa rutas de prueba en vez de secciones de mocks.
 * `icon` es obligatorio en `NavItemConfig`, pero `findActiveNavItem` no lo mira.
 */
export const TEST_NAV_SECTIONS: NavSection[] = [
  { id: 'primera', label: 'Primera sección', items: [{ label: 'Inicio', to: '/', icon: House }] },
  {
    id: 'segunda',
    label: 'Segunda sección',
    items: [{ label: 'Otra', to: '/otra', icon: Circle }],
  },
]
