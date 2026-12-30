import { createLink } from '@tanstack/react-router'
import { NavItemLink, Text } from 'millo-ui'

import { NAV_SECTIONS } from '../../../../constants/index.ts'
import { ES } from '../../../../../../translation/ES.ts'
import styles from './MainNav.module.css'

// `NavItemLink` de millo-ui envuelto con `createLink` de TanStack Router: cada ítem es un link
// real (se abre en otra pestaña, con el clic del medio o "copiar dirección"). TanStack marca el
// link de la pantalla actual con `aria-current="page"`, que `NavItemLink` resalta solo: no hace
// falta pasarle `active`.
const NavLink = createLink(NavItemLink)

interface MainNavProps {
  /** Se llama al tocar un ítem (el `MobileMenu` lo usa para cerrarse al navegar). */
  onNavigate?: () => void
}

/** Menú principal del layout privado, agrupado en secciones. */
export function MainNav({ onNavigate }: MainNavProps) {
  return (
    <nav aria-label={ES.privateLayout.mainNavLabel} className={styles.nav}>
      {NAV_SECTIONS.map((section) => {
        const sectionLabelId = `${section.id}-section-label`

        return (
          <div key={section.id}>
            <Text variant="bodyXsMedium" as="p" id={sectionLabelId} className={styles.sectionLabel}>
              {section.label}
            </Text>
            <ul aria-labelledby={sectionLabelId} className={styles.list}>
              {section.items.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    icon={item.icon}
                    activeOptions={{ exact: true }}
                    onClick={onNavigate}
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        )
      })}
    </nav>
  )
}
