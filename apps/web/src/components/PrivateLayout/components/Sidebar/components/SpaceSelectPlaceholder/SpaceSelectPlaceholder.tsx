import { Select } from 'millo-ui'

import { ES } from '../../../../../../translation/ES.ts'

/**
 * Selector de espacios, deshabilitado hasta que la HU de espacios lo haga funcional (ver
 * "Lugares reservados" de `specs/layout-base.md`).
 */
export function SpaceSelectPlaceholder() {
  return (
    <Select
      variant="secondary"
      aria-label={ES.privateLayout.spaceSelectLabel}
      placeholder={ES.privateLayout.spaceSelectPlaceholder}
      disabled
    />
  )
}
