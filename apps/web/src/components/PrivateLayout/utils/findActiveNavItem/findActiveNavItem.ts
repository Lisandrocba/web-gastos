import type { NavItemConfig, NavSection } from '../../constants/index.ts'

/**
 * Ítem del menú cuya ruta coincide con `pathname` (comparación exacta; cuando aparezcan rutas
 * anidadas se cambia a "empieza con", con su caso real). Lo usa `Topbar` para mostrar el nombre
 * de la sección actual.
 */
export function findActiveNavItem(
  sections: NavSection[],
  pathname: string,
): NavItemConfig | undefined {
  for (const section of sections) {
    const activeItem = section.items.find((item) => item.to === pathname)
    if (activeItem) return activeItem
  }
  return undefined
}
