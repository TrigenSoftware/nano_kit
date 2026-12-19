import type { Routes } from './types.js'
import type { Paths } from './paths.types.js'

export type * from './paths.types.js'

function mapRoutes<T>(routes: Routes, map: (pattern: string) => T) {
  return Object.fromEntries(
    Object.entries(routes).map(([route, pattern]) => [route, map(pattern)])
  )
}

/**
 * Builds path generators from route definitions.
 * Creates functions or static strings for generating URLs from route patterns.
 * @param routes - Object mapping route names to URL patterns
 * @returns Object with path generators for each route
 */
/* @__NO_SIDE_EFFECTS__ */
export function buildPaths<const R extends Routes>(routes: R) {
  return mapRoutes(routes, (pattern) => {
    // Parameters stand at the odd places, undefined for a splat
    const parts = pattern.replace(/\/$/, '').split(/\/(?::(\w+)(?:\(.+?\))?\??|\*$)/)

    return parts.length < 2
      ? parts[0] || '/'
      : (params: Record<string, string | number | undefined> = {}) => parts.map((part, i) => {
        if (i % 2 === 0) {
          return part
        }

        if (!part) {
          return params.splat ? `/${params.splat}` : ''
        }

        if (params[part] !== undefined) {
          return `/${encodeURIComponent(params[part])}`
        }

        if (import.meta.env.DEV && !new RegExp(`:${part}\\b[^/]*\\?`).test(pattern)) {
          console.warn(`[nano_kit/router] Route parameter "${part}" is missing: the path is built without it`)
        }

        return ''
      }).join('') || '/'
  }) as Paths<R>
}

/**
 * Adds a base path to all route patterns.
 * @param base - The base path to prepend.
 * @param routes - The original route patterns.
 * @returns New route patterns with the base path prepended.
 */
/* @__NO_SIDE_EFFECTS__ */
export function basePath<const R extends Routes>(base: string | null | undefined, routes: R): R {
  // A relative base, `./` of Vite, says nothing of the path that the app is at
  const prefix = base?.replace(/^\.|\/$/g, '')

  return prefix
    ? mapRoutes(routes, pattern => (prefix + pattern).replace(/\/$/, '')) as R
    : routes
}
