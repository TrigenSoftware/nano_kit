import type {
  Accessor,
  PickNonEmptyValue
} from '@nano_kit/store'
import type {
  CacheKey,
  Entry
} from '../cache.type.js'
import type {
  ClientContext,
  ClientSetting,
  QueryClientContext
} from '../context.type.js'
import {
  builders,
  getEntry,
  getShard
} from '../cache.js'
import { getNewData } from '../queries/infinite.js'
import type {
  Entity,
  EntityBuilder,
  EntityCapture,
  EntityMapper
} from './entities.type.js'

/**
 * Create a cache key builder of entities.
 * @param name - The name of the entities.
 * @returns The cache key builder: it takes an identifier or an entity.
 */
export function entity<T extends { id: number | string }>(name: string): Entity<T>

/**
 * Create a cache key builder of entities.
 * @param name - The name of the entities.
 * @param id - A function to get the identifier from an entity.
 * @returns The cache key builder: it takes an identifier or an entity.
 */
export function entity<T extends object>(name: string, id: (entity: T) => number | string): Entity<T>

/* @__NO_SIDE_EFFECTS__ */
export function entity<T extends { id: number | string }>(
  name: string,
  id = (entity: T) => entity.id
) {
  const shard = `#${name}`
  const builder = ((idOrEntity: number | string | T) => {
    const entityId = typeof idOrEntity === 'object' ? id(idOrEntity) : idOrEntity

    return {
      shard,
      // A list looks for all its entities again when any of them changes, so the key is the identifier as it is.
      // Only zero and an empty string are serialized: a key is never empty
      key: entityId || JSON.stringify([entityId]),
      params: [entityId]
    }
  }) as EntityBuilder<T>

  builder.shard = shard
  builder.i = id
  builders.push(builder)

  return builder
}

/**
 * Keep the entities of the data under keys of their own, so every query that has brought an entity shows its last version.
 * @param mapper - A function that captures the entities of the data, or the entity when the data is one.
 * @returns The client setting function.
 */
export function entities<R>(
  mapper: NoInfer<EntityMapper<PickNonEmptyValue<R>>>
): ClientSetting<ClientContext<R>>

/**
 * Keep the data under the key of its entity, and show the entity until the query has data of its own.
 * @param mapper - The entity that the data is.
 * @param id - A function to get the identifier of the entity from the parameters of the query,
 * which are missing while a required one has no value.
 * @returns The client setting function.
 */
export function entities<P extends unknown[], R>(
  mapper: NoInfer<Entity<PickNonEmptyValue<R> & object>>,
  id: (params: NoInfer<Partial<P>>) => number | string | null | undefined
): ClientSetting<QueryClientContext<P, R>>

/* @__NO_SIDE_EFFECTS__ */
export function entities(
  mapper: EntityMapper<object>,
  id?: (params: unknown[]) => number | string | null | undefined
): ClientSetting<QueryClientContext> {
  return (ctx) => {
    const mapData = (data: unknown, mapEntity: (entry: Entry, entity: unknown) => unknown) => {
      const capture = (EntityKey: EntityBuilder<object>, ...entity: unknown[]) => {
        const shard = getShard(ctx.c, EntityKey.shard)
        // No key is made for an entity that the cache holds
        const captureOne = (entity: unknown) => entity && mapEntity(
          shard.get(EntityKey.i(entity)) || getEntry(shard, EntityKey(entity)),
          entity
        )

        // The length tells an entity that has no value from no entity given
        return entity.length ? captureOne(entity[0]) : captureOne
      }

      return data && ('shard' in mapper
        ? capture(mapper as EntityBuilder<object>, data)
        : mapper(capture as EntityCapture, data))
    }
    const $showEntity = (entry: Entry, entity: unknown) => {
      const stored = entry.d()

      if (stored === null) {
        ctx.b?.(entry)
      }

      return stored ?? entity
    }

    ctx.g = (entry, data, latest, req) => {
      // Every answer of a mutation, which has no key, tells of a change that was made.
      // The one of a query is dropped along with its entities when the key was asked again or invalidated since
      if (!entry.k || latest && !entry.z) {
        mapData(getNewData(req, data), (stored, entity) => {
          stored.d(ctx.y(entity, stored, req, entry))
          stored.x = Date.now() + ctx.e!
          ctx.h?.(stored)

          return entity
        })
      }
    }

    ctx.v = (data, $key?: Accessor<CacheKey>) => {
      if (data || !id) {
        return mapData(data, $showEntity)
      }

      // Until the query has data of its own, it shows the entity its parameters name
      const EntityKey = mapper as Entity<object>
      const entityId = id($key!().params)

      return entityId === undefined || entityId === null
        ? null
        : $showEntity(getEntry(getShard(ctx.c, EntityKey.shard), EntityKey(entityId)), null)
    }
  }
}
