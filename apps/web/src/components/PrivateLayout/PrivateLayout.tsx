import { Outlet } from '@tanstack/react-router'
import { useState } from 'react'

import { MobileMenu } from './components/MobileMenu/index.ts'
import { Sidebar } from './components/Sidebar/index.ts'
import { Topbar } from './components/Topbar/index.ts'
import styles from './PrivateLayout.module.css'

/**
 * Layout de las pantallas privadas (hoy, `/`): menú lateral en escritorio, encabezado y
 * contenido. En tablet y celular el menú lateral no se ve y se abre desde el botón "Menú" del
 * encabezado (ver `specs/layout-base.md`, "Layout privado").
 */
export function PrivateLayout() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  return (
    <div className={styles.layout}>
      <div className={styles.sidebarWrapper}>
        <Sidebar />
      </div>
      <div className={styles.main}>
        <Topbar isMenuOpen={isMenuOpen} onOpenMenu={() => setIsMenuOpen(true)} />
        <main className={styles.content}>
          <Outlet />
        </main>
      </div>
      <MobileMenu open={isMenuOpen} onOpenChange={setIsMenuOpen} />
    </div>
  )
}
