import type {
  Location,
  Routes
} from './types.js'
import type { RouteLocation } from './navigation.types.js'
import { decode } from './utils.js'

type RouteMatcher<R extends Routes> = (location: Location) => RouteLocation<R>

// On a server, every request makes a navigation over the same routes: their matcher is created once
const matchers = /* @__PURE__ */ new WeakMap<Routes, RouteMatcher<Routes>>()

/* @__NO_SIDE_EFFECTS__ */
function createMatcher(routes: Routes): RouteMatcher<Routes> {
  // What the groups of the regex hold, in order: the parameters of a route, then the route itself
  const keys: string[] = []
  const sources = Object.entries(routes).map(([route, pattern]) => {
    const source = pattern
      .replace(/\/$/, '')
      // The path of a URL comes with spaces and non-ASCII characters encoded
      .replace(/[^!-~]+/g, encodeURIComponent)
      // /:param -> (?:/([^/]+)), /:param(a|b) -> (?:/(a|b)), with ? after the group when optional,
      // /* at the end -> (?:/(.+))?, and all special regex characters are escaped
      .replace(/\/(?::(\w+)(?:\((.+?)\))?(\??)|\*$)|[^\w/]/g, (match, param?: string, values = '[^/]+', optional = '') => {
        if (match[1]) {
          keys.push(param || 'splat')

          return param ? `(?:/(${values}))${optional}` : '(?:/(.+))?'
        }

        return `\\${match}`
      })

    keys.push(route)

    // The empty group tells which of the routes has matched
    return `${source}()`
  })
  // The slash at the end is the root path itself: nothing is left of `/`, or of a route whose only parameter is missing
  const regex = new RegExp(`^(?:${sources.join('|')})(?:^/)?$`, 'i')

  return (location) => {
    const routeLocation = location as RouteLocation<Routes>
    const params: Record<string, string> = {}
    const groups = regex.exec(location.pathname)

    routeLocation.route = null
    routeLocation.params = params

    // A group of another route, or of an optional parameter missing from the path, is undefined
    groups?.forEach((value, i) => {
      if (value) {
        if (i) {
          params[keys[i - 1]] = decode(value)
        }
      } else if (value === '') {
        routeLocation.route = keys[i - 1]
      }
    })

    return routeLocation
  }
}

/**
 * Creates a matcher that fills a location with its route and parameters, one for the same routes.
 * @internal
 * @param routes - Routes object defining path patterns.
 * @returns Function that takes a new location and returns it with the route.
 */
/* @__NO_SIDE_EFFECTS__ */
export function createRouteMatcher<R extends Routes>(routes: R): RouteMatcher<R> {
  let matcher = matchers.get(routes)

  if (!matcher) {
    matchers.set(routes, matcher = createMatcher(routes))
  }

  return matcher as RouteMatcher<R>
}
