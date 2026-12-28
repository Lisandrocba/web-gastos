import {
  Outlet,
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { MainNav } from '../MainNav.tsx'

/**
 * `MainNav` arma su navegación desde el `NAV_SECTIONS` real (hoy, un solo ítem "Inicio"), así
 * que no acepta secciones por prop. Para probar la regla de negocio que importa (el ítem activo
 * se marca con comparación exacta, no por prefijo: sin `activeOptions={{ exact: true }}` "Inicio"
 * quedaría activo en cualquier ruta) se arma un router de prueba con dos rutas reales: `/`
 * (donde vive "Inicio") y `/otra`, una ruta cualquiera que no está en el menú.
 */
function renderMainNavWithRouter(onNavigate?: () => void, initialPath = '/') {
  const rootRoute = createRootRoute({
    component: () => (
      <div>
        <MainNav onNavigate={onNavigate} />
        <Outlet />
      </div>
    ),
  })
  const homeRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/',
    component: () => <p>Contenido de Inicio</p>,
  })
  const otherRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/otra',
    component: () => <p>Contenido de Otra</p>,
  })
  const routeTree = rootRoute.addChildren([homeRoute, otherRoute])
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [initialPath] }),
  })

  return { ...render(<RouterProvider router={router} />), router }
}

describe('MainNav', () => {
  it('el ítem "Inicio" es un link con href "/"', async () => {
    renderMainNavWithRouter()

    const link = await screen.findByRole('link', { name: 'Inicio' })

    expect(link).toHaveAttribute('href', '/')
  })

  it('en una ruta que no es la suya, "Inicio" no se marca como la página actual', async () => {
    renderMainNavWithRouter(undefined, '/otra')

    await screen.findByText('Contenido de Otra')
    const link = screen.getByRole('link', { name: 'Inicio' })

    expect(link).not.toHaveAttribute('aria-current', 'page')
  })

  it('en /, "Inicio" se marca como la página actual', async () => {
    renderMainNavWithRouter()

    const link = await screen.findByRole('link', { name: 'Inicio' })

    expect(link).toHaveAttribute('aria-current', 'page')
  })

  it('al tocar "Inicio" desde otra ruta, navega a / sin recargar y lo marca como activo', async () => {
    const { router } = renderMainNavWithRouter(undefined, '/otra')
    await screen.findByText('Contenido de Otra')
    const link = screen.getByRole('link', { name: 'Inicio' })

    fireEvent.click(link)

    await screen.findByText('Contenido de Inicio')
    expect(router.state.location.pathname).toBe('/')
    expect(screen.getByRole('link', { name: 'Inicio' })).toHaveAttribute('aria-current', 'page')
  })

  it('llama a onNavigate al tocar el ítem', async () => {
    const onNavigate = vi.fn()
    renderMainNavWithRouter(onNavigate)
    const link = await screen.findByRole('link', { name: 'Inicio' })

    fireEvent.click(link)

    expect(onNavigate).toHaveBeenCalledTimes(1)
  })

  it('la navegación tiene el nombre accesible "Menú principal" y una sola sección "General"', async () => {
    renderMainNavWithRouter()

    const nav = await screen.findByRole('navigation', { name: 'Menú principal' })

    expect(nav).toHaveTextContent('General')
  })
})
