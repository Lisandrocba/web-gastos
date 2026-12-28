import { Text } from 'millo-ui'

import { ES } from '../../../../translation/ES.ts'
import { MainNav } from './components/MainNav/index.ts'
import { SpaceSelectPlaceholder } from './components/SpaceSelectPlaceholder/index.ts'
import styles from './Sidebar.module.css'

interface SidebarProps {
  /** Se llama al navegar desde un ítem del menú (el `MobileMenu` lo usa para cerrarse). */
  onNavigate?: () => void
}

/**
 * Marca, menú principal y, al pie, el selector de espacios. La usan el menú lateral de
 * escritorio (`PrivateLayout`) y el diálogo de tablet/celular (`MobileMenu`). Es un `<div>`: el
 * menú es parte de la navegación, no contenido complementario, así que no es un `<aside>`.
 */
export function Sidebar({ onNavigate }: SidebarProps) {
  return (
    <div className={styles.sidebar}>
      <Text variant="bodyBaseMedium" as="p">
        {ES.privateLayout.brand}
      </Text>
      <MainNav onNavigate={onNavigate} />
      <div className={styles.footer}>
        <SpaceSelectPlaceholder />
      </div>
    </div>
  )
}
