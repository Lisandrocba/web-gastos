import { fireEvent, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { renderApp } from '../../../mocks/index.ts'

describe('PrivateLayout', () => {
  it('tiene una navegación "Menú principal", un encabezado de página y una región principal con el título de la pantalla', async () => {
    renderApp('/')

    const nav = await screen.findByRole('navigation', { name: 'Menú principal' })
    const banner = screen.getByRole('banner')
    const main = screen.getByRole('main')

    expect(nav).toBeInTheDocument()
    expect(banner).toBeInTheDocument()
    expect(within(main).getByRole('heading', { level: 1, name: 'Web Gastos' })).toBeInTheDocument()
  })

  it('el menú tiene la sección "General" con el link "Inicio" que apunta a / y es el único marcado como la página actual', async () => {
    renderApp('/')

    const nav = await screen.findByRole('navigation', { name: 'Menú principal' })
    const homeLink = within(nav).getByRole('link', { name: 'Inicio' })

    expect(within(nav).getByText('General')).toBeInTheDocument()
    expect(homeLink).toHaveAttribute('href', '/')
    expect(homeLink).toHaveAttribute('aria-current', 'page')
    const currentLinks = within(nav)
      .getAllByRole('link')
      .filter((link) => link.getAttribute('aria-current') === 'page')
    expect(currentLinks).toHaveLength(1)
  })

  it('el encabezado muestra "Inicio" y un botón "Notificaciones" deshabilitado', async () => {
    renderApp('/')

    const banner = await screen.findByRole('banner')

    expect(within(banner).getByText('Inicio')).toBeInTheDocument()
    expect(within(banner).getByRole('button', { name: 'Notificaciones' })).toBeDisabled()
  })

  it('el link "Inicio" del menú principal tiene nombre accesible exactamente "Inicio" (la casa no se anuncia)', async () => {
    renderApp('/')

    const nav = await screen.findByRole('navigation', { name: 'Menú principal' })
    const homeLink = within(nav).getByRole('link', { name: 'Inicio' })

    expect(homeLink).toHaveAccessibleName('Inicio')
  })

  it('el botón "Notificaciones" está deshabilitado y no muestra texto visible', async () => {
    renderApp('/')

    const banner = await screen.findByRole('banner')
    const notificationsButton = within(banner).getByRole('button', { name: 'Notificaciones' })

    expect(notificationsButton).toBeDisabled()
    expect(notificationsButton).toHaveTextContent('')
  })

  it('el botón "Menú" se llama "Menú" y no muestra texto visible', async () => {
    renderApp('/')

    const menuButton = await screen.findByRole('button', { name: 'Menú' })

    expect(menuButton).toHaveTextContent('')
  })

  it('ningún elemento de la pantalla se anuncia como imagen', async () => {
    renderApp('/')
    await screen.findByRole('navigation', { name: 'Menú principal' })

    expect(screen.queryAllByRole('img')).toHaveLength(0)
  })

  it('al pie del menú hay un selector "Espacio" deshabilitado que dice "Elegí una opción"', async () => {
    renderApp('/')

    const nav = await screen.findByRole('navigation', { name: 'Menú principal' })
    const sidebar = nav.parentElement!
    const spaceSelect = within(sidebar).getByRole('combobox', { name: 'Espacio' })

    expect(spaceSelect).toBeDisabled()
    expect(within(sidebar).getByText('Elegí una opción')).toBeInTheDocument()
  })

  it('no hay buscador, botón "Nuevo movimiento" ni control para elegir el tema', async () => {
    renderApp('/')
    await screen.findByRole('navigation', { name: 'Menú principal' })

    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Nuevo movimiento' })).not.toBeInTheDocument()
    // Un solo combobox en toda la pantalla: el selector de espacios. Si hubiera un selector de
    // tema, también sería un combobox y este conteo lo detectaría.
    expect(screen.getAllByRole('combobox')).toHaveLength(1)
  })

  it('la marca "Web Gastos" del menú no es un título: hay un solo heading de nivel 1', async () => {
    renderApp('/')

    const nav = await screen.findByRole('navigation', { name: 'Menú principal' })
    const sidebar = nav.parentElement!

    expect(within(sidebar).getByText('Web Gastos')).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
  })

  describe('menú de tablet y celular', () => {
    it('tocar "Menú" abre el diálogo "Menú" con la navegación y el selector "Espacio" adentro', async () => {
      renderApp('/')
      const menuButton = await screen.findByRole('button', { name: 'Menú' })

      fireEvent.click(menuButton)

      const dialog = await screen.findByRole('dialog', { name: 'Menú' })
      expect(within(dialog).getByRole('navigation', { name: 'Menú principal' })).toBeInTheDocument()
      expect(within(dialog).getByRole('combobox', { name: 'Espacio' })).toBeInTheDocument()
    })

    it('el botón "Menú" pasa de aria-expanded="false" a "true" al abrirse', async () => {
      renderApp('/')
      const menuButton = await screen.findByRole('button', { name: 'Menú' })
      expect(menuButton).toHaveAttribute('aria-expanded', 'false')

      fireEvent.click(menuButton)

      await screen.findByRole('dialog', { name: 'Menú' })
      expect(menuButton).toHaveAttribute('aria-expanded', 'true')
    })

    it('con el menú abierto, tocar "Cerrar" lo cierra', async () => {
      renderApp('/')
      fireEvent.click(await screen.findByRole('button', { name: 'Menú' }))
      const dialog = await screen.findByRole('dialog', { name: 'Menú' })

      fireEvent.click(within(dialog).getByRole('button', { name: 'Cerrar' }))

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    it('con el menú abierto, apretar Escape lo cierra', async () => {
      renderApp('/')
      fireEvent.click(await screen.findByRole('button', { name: 'Menú' }))
      const dialog = await screen.findByRole('dialog', { name: 'Menú' })

      fireEvent(dialog, new Event('cancel', { cancelable: true }))

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    it('con el menú abierto, "Inicio" se llama exactamente "Inicio", "Cerrar" se llama "Cerrar" y nada se anuncia como imagen', async () => {
      renderApp('/')
      fireEvent.click(await screen.findByRole('button', { name: 'Menú' }))
      const dialog = await screen.findByRole('dialog', { name: 'Menú' })

      const homeLink = within(dialog).getByRole('link', { name: 'Inicio' })
      const closeButton = within(dialog).getByRole('button', { name: 'Cerrar' })

      expect(homeLink).toHaveAccessibleName('Inicio')
      expect(closeButton).toHaveAccessibleName('Cerrar')
      expect(screen.queryAllByRole('img')).toHaveLength(0)
    })

    it('con el menú abierto, tocar "Inicio" adentro lo cierra y se ve la página de inicio', async () => {
      const { router } = renderApp('/')
      fireEvent.click(await screen.findByRole('button', { name: 'Menú' }))
      const dialog = await screen.findByRole('dialog', { name: 'Menú' })
      const homeLink = within(dialog).getByRole('link', { name: 'Inicio' })

      fireEvent.click(homeLink)

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(router.state.location.pathname).toBe('/')
      expect(screen.getByRole('heading', { level: 1, name: 'Web Gastos' })).toBeInTheDocument()
    })
  })
})
