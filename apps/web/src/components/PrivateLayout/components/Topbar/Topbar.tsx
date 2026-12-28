import { useLocation } from '@tanstack/react-router'
import { Button, Text } from 'millo-ui'

import { ES } from '../../../../translation/ES.ts'
import { NAV_SECTIONS } from '../../constants/index.ts'
import { findActiveNavItem } from '../../utils/findActiveNavItem/index.ts'
import styles from './Topbar.module.css'

interface TopbarProps {
  isMenuOpen: boolean
  onOpenMenu: () => void
}

/**
 * Encabezado del layout privado: el botón "Menú" (solo se ve por debajo de 1024 px, oculto por
 * CSS), el nombre de la sección actual y el botón "Notificaciones", deshabilitado.
 */
export function Topbar({ isMenuOpen, onOpenMenu }: TopbarProps) {
  const pathname = useLocation({ select: (location) => location.pathname })
  const activeItem = findActiveNavItem(NAV_SECTIONS, pathname)

  return (
    <header className={styles.header}>
      <Button
        variant="secondary"
        size="md"
        className={styles.menuButton}
        aria-haspopup="dialog"
        aria-expanded={isMenuOpen}
        onClick={onOpenMenu}
      >
        {ES.privateLayout.menu}
      </Button>
      <Text variant="bodyBaseMedium" as="p" className={styles.sectionName}>
        {activeItem?.label ?? ''}
      </Text>
      <Button
        variant="secondary"
        size="md"
        iconOnly
        icon="envelope"
        aria-label={ES.privateLayout.notifications}
        disabled
      />
    </header>
  )
}
