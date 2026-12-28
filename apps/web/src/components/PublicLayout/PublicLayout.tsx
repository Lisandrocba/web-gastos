import { Outlet } from '@tanstack/react-router'
import { Text } from 'millo-ui'

import { ES } from '../../translation/ES.ts'
import { BrandPanel } from './components/BrandPanel/index.ts'
import styles from './PublicLayout.module.css'

/**
 * Layout de las pantallas públicas (hoy, `/login`): panel de marca a la izquierda y el contenido
 * centrado a la derecha. Por debajo de 1024 px el panel se oculta y queda una marca compacta
 * arriba del contenido (ver `specs/layout-base.md`, "Layout público").
 */
export function PublicLayout() {
  return (
    <div className={styles.layout}>
      <BrandPanel />
      <main className={styles.content}>
        <Text variant="h5" as="p" className={styles.compactBrand}>
          {ES.publicLayout.brand}
        </Text>
        <div className={styles.contentInner}>
          <Outlet />
        </div>
      </main>
    </div>
  )
}
