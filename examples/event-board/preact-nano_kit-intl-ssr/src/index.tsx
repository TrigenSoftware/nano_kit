import {
  failed,
  layout,
  loadable,
  notFound,
  page
} from '@nano_kit/preact-router'
import { routes } from './stores/router'
import * as Layout from './ui/pages/Layout'
import * as Failed from './ui/pages/Failed'
import './app.css'

declare module '@nano_kit/router' {
  interface AppContext {
    routes: typeof routes
  }
}

export { routes }

export const pages = [
  layout(Layout, [
    page('home', loadable(() => import('./ui/pages/Home'))),
    page('login', loadable(() => import('./ui/pages/Login'))),
    page('newEvent', loadable(() => import('./ui/pages/NewEvent'))),
    page('event', loadable(() => import('./ui/pages/Event'))),
    notFound(loadable(() => import('./ui/pages/NotFound')))
  ]),
  // Eager, so that showing it never depends on loading more code
  failed(Failed)
]
