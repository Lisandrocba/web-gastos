/**
 * jsdom no implementa `HTMLDialogElement.prototype.showModal` ni `close`: sin esto, el `Modal`
 * de millo-ui (y el `MobileMenu` que lo usa) tira al abrirse en los tests. Define las versiones
 * mínimas que necesita: marcar `open` y, al cerrar, disparar el evento `close` que escucha React.
 */
export function installDialogPolyfill(): void {
  const dialogPrototype = HTMLDialogElement.prototype

  if (!dialogPrototype.showModal) {
    dialogPrototype.showModal = function showModal(this: HTMLDialogElement) {
      this.open = true
    }
  }

  if (!dialogPrototype.close) {
    dialogPrototype.close = function close(this: HTMLDialogElement) {
      this.open = false
      this.dispatchEvent(new Event('close'))
    }
  }
}
