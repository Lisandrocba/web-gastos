import type { RouterHistory } from '@tanstack/react-router'
import { Outlet, createRootRoute, createRoute, createRouter } from '@tanstack/react-router'

import { ROUTE_PATHS } from '../constants/index.ts'
import { HomePage } from '../pages/HomePage/index.ts'
import { LoginPage } from '../pages/LoginPage/index.ts'
import { NotFoundPage } from '../pages/NotFoundPage/index.ts'

const rootRoute = createRootRoute({
  component: Outlet,
  notFoundComponent: NotFoundPage,
})

const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: ROUTE_PATHS.home,
  component: HomePage,
})

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: ROUTE_PATHS.login,
  component: LoginPage,
})

const routeTree = rootRoute.addChildren([homeRoute, loginRoute])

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
