import type { RouterHistory } from '@tanstack/react-router'
import { Outlet, createRootRoute, createRoute, createRouter } from '@tanstack/react-router'

import { PrivateLayout } from '../components/PrivateLayout/index.ts'
import { PublicLayout } from '../components/PublicLayout/index.ts'
import { ROUTE_PATHS } from '../constants/index.ts'
import { HomePage } from '../pages/HomePage/index.ts'
import { LoginPage } from '../pages/LoginPage/index.ts'
import { NotFoundPage } from '../pages/NotFoundPage/index.ts'

const rootRoute = createRootRoute({
  component: Outlet,
  notFoundComponent: NotFoundPage,
})

// Rutas de layout sin `path`: no cambian las URLs, solo agrupan pantallas bajo un mismo layout
// (ver "Rutas" de `specs/layout-base.md`).
const privateLayoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'private',
  component: PrivateLayout,
})

const publicLayoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'public',
  component: PublicLayout,
})

const homeRoute = createRoute({
  getParentRoute: () => privateLayoutRoute,
  path: ROUTE_PATHS.home,
  component: HomePage,
})

const loginRoute = createRoute({
  getParentRoute: () => publicLayoutRoute,
  path: ROUTE_PATHS.login,
  component: LoginPage,
})

const routeTree = rootRoute.addChildren([
  privateLayoutRoute.addChildren([homeRoute]),
  publicLayoutRoute.addChildren([loginRoute]),
])

interface CreateAppRouterOptions {
  /** Historia en memoria para los tests; sin ella usa la del navegador. */
  history?: RouterHistory
}

/** Arma el router de la app. Función (y no un singleton) para que cada test tenga el suyo. */
export function createAppRouter({ history }: CreateAppRouterOptions = {}) {
  return createRouter({ routeTree, history })
}

export type AppRouter = ReturnType<typeof createAppRouter>

declare module '@tanstack/react-router' {
  interface Register {
    router: AppRouter
  }
}
