import { batch } from '@nano_kit/store'
import type { CacheKey } from '../cache.type.js'
import type { ClientExtension } from '../context.type.js'
import type { KeysExtension } from './keys.type.js'

/**
 * Extend the client with iteration over cached keys.
 * @returns The client extension.
 */
/* @__NO_SIDE_EFFECTS__ */
export function keys(): ClientExtension<KeysExtension> {
  return (ctx, client) => {
    client.eachKey = (key, callback) => batch(() => {
      // A copy: an entry that is put back after it was invalidated would be met again, and so without an end
      [...ctx.c.get(key.shard)?.values() || []].forEach(entry => callback(entry.k as CacheKey<never, never>))
    })
  }
}
