import { Modal } from 'millo-ui'

import { ES } from '../../../../translation/ES.ts'
import { Sidebar } from '../Sidebar/index.ts'

interface MobileMenuProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/**
 * Menú de tablet y celular: el `Modal` de millo-ui a pantalla completa, con el mismo contenido
 * que el menú lateral. `Modal` ya resuelve Escape, el foco atrapado y el botón "Cerrar".
 */
export function MobileMenu({ open, onOpenChange }: MobileMenuProps) {
  return (
    <Modal open={open} onOpenChange={onOpenChange} size="full" title={ES.privateLayout.menu}>
      <Sidebar onNavigate={() => onOpenChange(false)} />
    </Modal>
  )
}
