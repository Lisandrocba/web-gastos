import { House } from 'lucide-react'
import type { IconComponent } from 'millo-ui'

import { ROUTE_PATHS } from '../../../constants/index.ts'
import { ES } from '../../../translation/ES.ts'

export interface NavItemConfig {
  label: string
  to: string
  icon: IconComponent
}

export interface NavSection {
  id: string
  label: string
  items: NavItemConfig[]
}

/**
 * Secciones del menú principal. Hoy solo "General" con "Inicio"; cada HU que agregue una
 * pantalla privada suma su ítem acá (ver `specs/layout-base.md`, "Menú").
 */
export const NAV_SECTIONS: NavSection[] = [
  {
    id: 'general',
    label: ES.privateLayout.generalSection,
    items: [{ label: ES.privateLayout.home, to: ROUTE_PATHS.home, icon: House }],
  },
]
