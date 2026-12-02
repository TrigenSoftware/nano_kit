import {
  type Accessor,
  computed,
  isFunction
} from '@nano_kit/store'
import {
  type Fieldset,
  type Inner,
  type SetValidator,
  type Validator,
  field
} from './field.js'
import {
  type Values,
  values
} from './fields.js'

/**
 * Create a set of fields: a field whose value is a structure of fields, like a group or a list of rows.
 * The functions of the package take the set and then the fields it holds. The structure it was created
 * with is its initial value: a reset brings it back, and another structure makes the set dirty.
 * @param initial - The structure, or a function that builds it. The function is called again only when what it reads has changed.
 * @param validators - Validators, they get the values of the structure. What they tell are the errors of the set itself.
 * @returns The set.
 */
export function fieldset<S, const E = unknown>(
  initial: S | Accessor<S>,
  // TypeScript learns a structure with fields created in place after its first look
  // at the validators: until the structure is known, any validator is let through
  ...validators: Validator<NoInfer<unknown extends S ? any : Values<S>>, E>[]
): Fieldset<S, E> {
  const $set = field<unknown>(isFunction(initial) ? computed(initial) : initial) as Inner
  // The same values for every validator, until a field of the set changes
  const $values = values($set)

  $set.node.s = true
  // A validator may have its own way to stand on a set, as a schema does. It may reach
  // the fields of the set, so the function is not marked as free of side effects
  $set.node.v = validators.map(
    validate => (validate as SetValidator).b?.($set, $values) || (() => validate($values() as Values<S>))
  )

  return $set as unknown as Fieldset<S, E>
}
