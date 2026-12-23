import { act, fireEvent, screen, within } from '@testing-library/react'
import { toast } from 'millo-ui'

/** Nombre por defecto que millo-ui le da a la región donde aparecen los toasts. */
const NOTIFICATIONS_REGION_NAME = 'Notificaciones'

/**
 * jsdom (en esta versión) no define `window.AnimationEvent`, así que React cae a escuchar el
 * nombre de evento con prefijo (`webkitAnimationEnd`, el único que el `style` de jsdom expone) en
 * vez del estándar `animationend` que dispara `fireEvent.animationEnd`. Se disparan los dos para
 * que el `onAnimationEnd` de millo-ui se entere sin importar cuál de los dos escuche React.
 */
const ANIMATION_END_EVENT_TYPES = ['animationend', 'webkitAnimationEnd']

/**
 * Dispara el fin de la animación de salida de cada toast cerrado, como lo hace el navegador: es
 * el único camino para que millo-ui lo saque del store y del DOM. Sin esto, en jsdom (que no
 * corre animaciones) un toast cerrado queda en el DOM con `data-state="closed"` e `inert`.
 */
export function finishToastAnimations(): void {
  const region = screen.queryByRole('region', { name: NOTIFICATIONS_REGION_NAME })
  if (!region) return

  within(region)
    .queryAllByRole('listitem')
    .forEach((item) => {
      ANIMATION_END_EVENT_TYPES.forEach((type) =>
        fireEvent(item, new Event(type, { bubbles: true, cancelable: true })),
      )
    })
}

/**
 * Cierra cualquier toast abierto y termina su animación, para que ningún test herede el toast del
 * anterior: el store de `toast()` es un módulo global que sobrevive entre tests del mismo archivo.
 */
export function resetToasts(): void {
  act(() => {
    toast.dismiss()
  })
  finishToastAnimations()
}
