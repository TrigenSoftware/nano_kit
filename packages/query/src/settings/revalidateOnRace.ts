import type {
  ClientSetting,
  QueryClientContext
} from '../context.type.js'
import type { InfinitePages } from '../queries/infinite.type.js'
import {
  markStale,
  resetEntries
} from '../cache.js'
import { getClientContext } from '../context.js'
import { abortSignal } from '../request.js'
import type {
  DataTime,
  RacedClientContext,
  RacedEntry,
  RacedRequestContext
} from './revalidateOnRace.type.js'

// What is done within one millisecond has an order as well
const STEP = 0.001
let time = 0

/**
 * Get the time to compare requests and writes by. All the tabs take it from the clock of the machine.
 * @param seen - The time that another client has told of: it can be ahead, as the clock can be set back.
 * @returns The time, later than any given before.
 */
function tick(seen = 0) {
  return time = Math.max(Date.now(), time + STEP, seen)
}

function followWrites(client: QueryClientContext) {
  // What was written in this turn of the event loop, until a mutation takes it as its own
  const written = new Set<RacedEntry>()
  const revalidate = (entry: RacedEntry) => resetEntries(client.c, entry.k!, markStale)
  // Whether the entry keeps what it has rather than takes the data of the request. The data of an entity
  // comes with the answer for another entry, its source, and this one is asked for again when the answer is older
  const keeps = (entry: RacedEntry, req: Pick<RacedRequestContext, 'f' | 'r'>, source: RacedEntry) => {
    const [dataTime, isWritten] = entry.o || []

    if (entry.w?.size) {
      // The server does not have it until the mutation is over
      source.t = 0
      entry.w.forEach(waiting => waiting.add(source))
    } else if (!(entry.f! > req.f! || entry.g! > req.f!)) {
      return false
    } else if (!req.r) {
      // One repeat in a row, or frequent writes would keep the requests going
      req.r = source.r = true
      revalidate(source)
    }

    // An update that has found no data has written nothing
    return entry.d() !== null && (isWritten || dataTime! > req.f!)
  }

  client.i = function onRequest(this: RacedClientContext, entry: RacedEntry, req: RacedRequestContext, response) {
    if (entry.k) {
      req.u = this
      req.f = tick()
      req.r = entry.r
      entry.r = false

      return
    }

    // The entries that wait for the mutation
    const waiting = new Set<RacedEntry>()
    const take = () => written.forEach((entry) => {
      (entry.w ||= new Set()).add(waiting.add(entry))
      written.delete(entry)
    })
    const end = () => waiting.forEach((entry) => {
      waiting.delete(entry)
      entry.w?.delete(waiting)
      // The server has the data only now
      entry.g = tick()
      // After the callbacks of the mutation, which can revalidate it themselves
      queueMicrotask(() => entry.w?.size || entry.t || revalidate(entry))
    })

    // What the mutator has written before its first `await`
    take()
    // What it writes later is known by the undo that `onError` is given right after
    req.w = take
    // An aborted request may never settle
    abortSignal(req).addEventListener('abort', end)
    void response.then(end, end)
  }

  client.y = (data, entry: RacedEntry, req: RacedRequestContext | undefined, source: RacedEntry = entry) => {
    const sender = req?.u

    // By hand or by a mutation. What a query writes to its own key as it goes comes with its request, as its answer does
    if (!sender) {
      entry.o = [entry.f = tick(), true]
      written.add(entry)
      queueMicrotask(() => written.clear())
    } else if (
      sender.u
      // The answer to an operation and the next page are asked for by hand, so nothing would ask for them again
      && (entry !== source || !sender.a && !req.n)
    ) {
      if (keeps(entry, req, source)) {
        const kept = entry.d()

        return entry === source
          ? kept
          // The fields that the written entity lacks are taken all the same
          : {
            ...data as object,
            ...kept as object
          }
      }

      entry.o = [req.f!]
    }

    return data
  }

  client.j = (entry: RacedEntry, mark) => {
    const [dataTime, isWritten] = mark as DataTime | null || []
    const request: RacedRequestContext | undefined = entry.p

    tick(dataTime)

    // The next page on its way is added to the pages that are here.
    // A client without the setting tells no time, and the answer to the request in flight is newer
    if (request && (request.n || !dataTime)) {
      return false
    }

    if (isWritten) {
      // What was written here since is newer
      if (entry.f! > dataTime!) {
        return false
      }

      entry.f = dataTime
    } else if (keeps(entry, {
      f: dataTime,
      r: !!request
    }, entry)) {
      // The other client shows the older answer by now, so it gets back what is here. One with more pages loaded
      // asks for them again instead, and would do so over and over, so it waits until the mutation is over
      if (!entry.w?.size || !(entry.d() as Partial<InfinitePages<unknown, unknown>>).pages) {
        client.h?.(entry)
      }

      return false
    }

    return true
  }
}

/**
 * Keep what was written to the cache when an older answer comes: one whose request was sent before the write.
 * The key is revalidated instead: at once, or when the mutation is over if it has written the data before its own request.
 * @param enabled - Whether the setting is on: `false` turns the one of the client off for a query.
 * @returns The client setting function.
 */
/* @__NO_SIDE_EFFECTS__ */
export function revalidateOnRace(enabled = true): ClientSetting<QueryClientContext> {
  return (ctx: RacedClientContext) => {
    const client = getClientContext(ctx)

    ctx.u = enabled

    if (!client.i) {
      followWrites(client)
    }
  }
}
