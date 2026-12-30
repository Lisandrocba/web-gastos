import { useLocation } from '@tanstack/react-router'
import { Bell, Menu } from 'lucide-react'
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
 * Encabezado del layout privado: el botón "Menú" (solo ícono, se ve por debajo de 1024 px,
 * oculto por CSS), el nombre de la sección actual y el botón "Notificaciones" (solo ícono),
 * deshabilitado.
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
        iconOnly
        icon={Menu}
        aria-label={ES.privateLayout.menu}
        aria-haspopup="dialog"
        aria-expanded={isMenuOpen}
        onClick={onOpenMenu}
      />
      <Text variant="bodyBaseMedium" as="p" className={styles.sectionName}>
        {activeItem?.label ?? ''}
      </Text>
      <Button
        variant="secondary"
        size="md"
        iconOnly
        icon={Bell}
        aria-label={ES.privateLayout.notifications}
        disabled
      />
    </header>
  )
}
