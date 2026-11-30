import {
  type ReadableSignal,
  computed
} from '@nano_kit/store'
import type {
  Inner,
  SetValidator,
  Validator
} from './field.js'
import { $each } from './fields.js'

interface Issue {
  readonly message: string
  readonly path?: readonly (PropertyKey | PathSegment)[] | undefined
}

interface PathSegment {
  readonly key: PropertyKey
}

interface Result {
  readonly issues?: readonly Issue[] | undefined
}

/**
 * A schema of a library that follows the Standard Schema, like Zod, Valibot and ArkType.
 * It is the part of the interface of the specification the package reads.
 */
interface StandardSchemaV1<I = unknown> {
  readonly '~standard': {
    readonly validate: (value: unknown) => Result | Promise<Result>
    readonly types?: {
      readonly input: I
    } | undefined
  }
}

/**
 * Create a validator from a schema that follows the Standard Schema. Its errors are the messages of the problems
 * the schema has found. A field tells all of them. A set of fields hands them to its fields by the paths of the
 * problems, and tells itself the ones no field has taken. A schema that answers later, with a promise, is not
 * checked: it lets every value pass.
 * @param standard - The schema.
 * @returns The validator.
 */
/* @__NO_SIDE_EFFECTS__ */
export function schema<I>(standard: StandardSchemaV1<I>): Validator<I, string> {
  const ask = (value: unknown) => (standard['~standard'].validate(value) as Result).issues
  const rule: SetValidator = value => ask(value)?.map(issue => issue.message)

  rule.b = ($set, $values) => {
    const taught = new WeakSet<Inner>()
    // The schema is asked once for the values, whatever the count of the fields
    const $found: ReadableSignal<Map<Inner, string[]>> = computed(() => {
      const found = new Map<Inner, string[]>()
      // A path is written as the paths of fields are
      let rest = (ask($values()) || []).map(issue => [
        (issue.path || []).map(segment => (segment as PathSegment).key ?? segment).join('.'),
        issue.message
      ] as const)

      $each($set(), ($field, path) => {
        const own: string[] = []

        // A field learns of the schema once: from then on it tells the problems found for it
        if (!taught.has($field)) {
          taught.add($field)
          $field.node.v.push(() => $found().get($field))
          // What the field has told without the schema is not kept
          $field.node.f = undefined
        }

        // A field takes the problems of its path, and of the paths under it when nothing goes into it
        rest = rest.filter(([at, message]) => (
          at !== path && ($field.node.s || !at.startsWith(`${path}.`))
        ) || !own.push(message))
        found.set($field, own)
      })
      // What no field has taken the set tells itself
      found.set($set, rest.map(([, message]) => message))

      return found
    })

    // The fields learn of the schema before the set is checked: a field may be checked alone.
    // To teach them without asking the schema takes a walk of its own, and it is not worth its bytes
    $found()

    return () => $found().get($set)
  }

  return rule as Validator<I, string>
}
