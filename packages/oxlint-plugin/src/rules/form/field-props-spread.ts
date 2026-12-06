import type {
  KitImport,
  KitImports
} from '../../utils/kit.ts'
import type { Rule } from '../../utils/rule.ts'
import {
  collectKitImports,
  isFrom,
  kitReference
} from '../../utils/kit.ts'

/**
 * The props each hook sets on the element its props are spread on. `type` is not among them: the hooks put it
 * before the props of their second argument, so it can be replaced. The handler of a change is in `CHANGE_HANDLERS`.
 */
const HOOK_PROPS: Record<string, string[]> = {
  useFormField: ['aria-invalid', 'onBlur'],
  useTextField: ['aria-invalid', 'onBlur', 'value'],
  useNumberField: ['aria-invalid', 'onBlur', 'value'],
  useCheckboxField: ['aria-invalid', 'onBlur', 'checked'],
  useRadioField: ['aria-invalid', 'onBlur', 'value', 'checked'],
  useFileField: ['aria-invalid', 'onBlur'],
  useForm: ['ref', 'noValidate', 'aria-busy', 'onSubmit', 'onReset']
}
/**
 * The hooks that write what the control holds to the field with a handler of a change.
 * `useFormField` leaves the value and its changes to the control.
 */
const CHANGING_HOOKS = new Set(['useTextField', 'useNumberField', 'useCheckboxField', 'useRadioField', 'useFileField'])
/**
 * The adapters with the hooks, and the handler of a change their hooks set.
 */
const CHANGE_HANDLERS: Record<string, string> = {
  '@nano_kit/react-form': 'onChange',
  '@nano_kit/preact-form': 'onInput'
}
const ADAPTERS = Object.keys(CHANGE_HANDLERS)
/**
 * What breaks when a prop after the spread replaces the one of the hook.
 */
const BREAKS: Record<string, string> = {
  'aria-invalid': 'the hook no longer tells whether the field has errors, which assistive technologies and the focus after a failed submit rely on',
  onBlur: 'the field is no longer checked as the control is left',
  value: 'the control no longer shows the value of the field',
  checked: 'the control no longer shows the value of the field',
  onChange: 'the field is no longer written, and a controlled control takes no input',
  onInput: 'the field is no longer written, and a controlled control takes no input',
  ref: 'after a failed submit focus no longer goes to the control to fix',
  noValidate: 'the browser may check the form on its own and stop a submit before the form does',
  'aria-busy': 'the form no longer tells assistive technologies that a submit is going',
  onSubmit: 'a submit of the element no longer submits the form',
  onReset: 'a reset of the element no longer resets the form'
}

/**
 * Lists the props a hook sets on the element its props are spread on.
 * @param hook - The hook.
 * @returns The props, or null if the function is not a hook of a form. The handler of a change
 * is left out for a hook from the app's own re-export of the kit: it is `onChange` in React and `onInput` in Preact,
 * and the re-export does not tell which.
 */
function propsOf(hook: KitImport): string[] | null {
  if (!Object.hasOwn(HOOK_PROPS, hook.name) || !isFrom(hook, ADAPTERS)) {
    return null
  }

  const props = HOOK_PROPS[hook.name]
  const change = Object.hasOwn(CHANGE_HANDLERS, hook.source) ? CHANGE_HANDLERS[hook.source] : null

  return change && CHANGING_HOOKS.has(hook.name) ? [...props, change] : props
}

/**
 * Tells how to keep what a prop set after the spread does without replacing the one of the hook.
 * @param prop - The name of the prop.
 * @param hook - The hook as it is called.
 * @returns The fix.
 */
function fixOf(prop: string, hook: string): string {
  if (prop === 'ref') {
    return `Pass it in the second argument of \`${hook}\`, which gives it the element too.`
  }

  if (prop.startsWith('on')) {
    return `Pass it in the second argument of \`${hook}\`, which calls it after its own.`
  }

  if (prop === 'value' || prop === 'checked') {
    return 'Remove it, or bind the control with `useFormField`, which leaves the value and its changes to the control.'
  }

  return 'Remove it: the hook sets it.'
}

/**
 * Finds the call a variable takes the first element of: `const [name] = call(…)`.
 * @param context - The rule context.
 * @param identifier - An identifier that refers to the variable.
 * @returns The call, or null if the variable is declared in another way.
 */
function tupleCall(context: any, identifier: any): any {
  for (let scope = context.sourceCode.getScope(identifier); scope; scope = scope.upper) {
    const variable = scope.set.get(identifier.name)

    if (variable) {
      const [definition] = variable.defs
      const declarator = definition?.node

      return declarator?.type === 'VariableDeclarator'
        && declarator.id.type === 'ArrayPattern'
        && declarator.id.elements[0] === definition.name
        && declarator.init?.type === 'CallExpression'
        ? declarator.init
        : null
    }
  }

  return null
}

export default {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow a prop after a spread of the props of a form hook that replaces the prop the hook sets.',
      url: 'https://nano-kit.js.org/lint/form/field-props-spread'
    },
    schema: []
  },
  create(context) {
    let imports: KitImports

    return {
      Program(program) {
        imports = collectKitImports(program, context)
      },
      JSXSpreadAttribute(node) {
        // A spread of a member, as `{...fields.email}`, is not followed
        if (node.argument.type !== 'Identifier') {
          return
        }

        const call = tupleCall(context, node.argument)
        const hook = call && kitReference(call.callee, imports)
        const props = hook && propsOf(hook)

        if (!props) {
          return
        }

        const { attributes } = node.parent
        const spread = node.argument.name
        const hookCall = context.sourceCode.getText(call.callee)

        for (const attribute of attributes.slice(attributes.indexOf(node) + 1)) {
          const prop = attribute.type === 'JSXAttribute' && attribute.name.type === 'JSXIdentifier'
            ? attribute.name.name
            : null

          if (prop && props.includes(prop)) {
            context.report({
              node: attribute,
              message: `\`${prop}\` after \`{...${spread}}\` replaces the one of \`${hookCall}\`: ${BREAKS[prop]}. ${fixOf(prop, hookCall)}`
            })
          }
        }
      }
    }
  }
} satisfies Rule
