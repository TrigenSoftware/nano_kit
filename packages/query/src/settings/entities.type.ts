import type { EmptyValue } from '@nano_kit/store'
import type {
  CacheKey,
  CacheShardKey
} from '../cache.type.js'

/** Builds a key of one entity from its identifier or from the entity. In place of a key it is the key of all the entities of its name. */
export type Entity<T extends object> = (
  (idOrEntity: number | string | T) => CacheKey<[id: number | string], T | null>
) & CacheShardKey<[id: number | string], T | null>

/**
 * What an entity is inside: the mapper finds an entry by the identifier alone.
 * @internal
 */
export type EntityBuilder<T extends object> = Entity<T> & {
  /** getId - Gets the identifier from an entity. */
  i(entity: T): number | string
}

/**
 * Marks an entity in the data: the cache holds it under its own key, and the data shows it from there.
 * An empty value stays as it is.
 */
export interface EntityCapture {
  <T extends object>(EntityKey: Entity<T>): <V extends T | EmptyValue>(entity: V) => V
  <T extends object, V extends T | EmptyValue>(EntityKey: Entity<T>, entity: V): V
}

/** Captures the entities of the data, or is the entity that the data is. */
export type EntityMapper<R> = (
  (capture: EntityCapture, data: R) => R
) | Entity<R extends object ? R : never>
