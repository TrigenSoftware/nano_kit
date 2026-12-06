import type { KitImports } from '../../utils/kit.ts'
import type { Rule } from '../../utils/rule.ts'
import {
  calleeName,
  enclosingFunction,
  firstAwait,
  functionName,
  isFunction,
  isSyncArrayCallback,
  propertyName
} from '../../utils/ast.ts'
import {
  COMPONENT_NAME,
  HOOK_NAME,
  isJsxFile,
  isReactModule
} from '../../utils/conventions.ts'
import {
  collectKitImports,
  kitReference
} from '../../utils/kit.ts'

/**
 * Kit functions that call their callbacks later, when the injection context is gone.
 * `effect$` of nanoviews is the kit's `deferEffect`.
 */
const DEFERRING = new Set([
  'computed',
  'resolved',
  'selector',
  'effect',
  'deferEffect',
  'action',
  'onMount',
  'onMountEffect',
  'onMountEffectScope',
  'subscribe',
  'listen',
  'observe'
])
/**
 * Timers, which call their callbacks later, as globals or as methods of `window`.
 */
const TIMERS = new Set<string | null>([
  'setTimeout',
  'setInterval',
  'queueMicrotask',
  'requestAnimationFrame'
])
/**
 * Methods of a promise and of an event target, which call their callbacks later.
 */
const DEFERRING_METHODS = new Set<string | null>([
  'then',
  'catch',
  'finally',
  'addEventListener'
])
/**
 * The name of an event handler, as a JSX attribute or a property of the attributes of an element.
 */
const HANDLER_NAME = /^on[A-Z]/

/**
 * Finds the code an `inject()` call runs in: the closest function, or the field of an instance it initializes.
 * A field of an instance is initialized as the class is constructed: DI constructs a token in the context,
 * and any other class may be constructed in a factory. A static field runs where the class is declared.
 * @param node - The call.
 * @returns The function or the field, or null at the top level of the module.
 */
function findRunner(node: any): any {
  for (let child = node, current = node.parent; current; child = current, current = current.parent) {
    if (isFunction(current) || (current.type === 'PropertyDefinition' && !current.static && current.value === child)) {
      return current
    }
  }

  return null
}

/**
 * Writes a call the way the messages name it: `computed()`, `kit.computed()` or `.then()`.
 * @param call - A call expression with a named callee.
 * @returns The name of the call.
 */
function callLabel(call: any): string {
  const { callee } = call

  if (callee.type === 'Identifier') {
    return `${callee.name}()`
  }

  const name = calleeName(call)

  return callee.object.type === 'Identifier' ? `${callee.object.name}.${name}()` : `.${name}()`
}

export default {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow `inject()` where the injection context is surely gone: in a callback that runs later, after `await`, at the top level of a module and in a React or Preact component or hook.',
      url: 'https://nano-kit.js.org/lint/store/inject-context'
    },
    schema: []
  },
  create(context) {
    const { filename } = context
    const svelte = filename.endsWith('.svelte')
    const jsx = isJsxFile(filename)
    /**
     * How to get a dependency where the context is still there, by the kind of the file.
     */
    const getItEarlier = svelte
      ? 'with `getInject()` at the top of the component script, or with `inject()` at the start of the factory,'
      : jsx
        ? 'with `useInject()` at the start of the component, or with `inject()` at the start of the factory,'
        : 'with `inject()` at the start of the factory or the render,'
    /**
     * Tells whether a call calls a function passed to it later: a kit function, a timer, a promise or an event target.
     * @param call - The call a function is passed to.
     * @returns Whether the function runs later.
     */
    const callsLater = (call: any): boolean => {
      const kit = kitReference(call.callee, imports)

      if (kit) {
        return DEFERRING.has(kit.name)
      }

      const name = calleeName(call)

      return TIMERS.has(name) || (call.callee.type === 'MemberExpression' && DEFERRING_METHODS.has(name))
    }
    /**
     * Tells why the injection context is surely gone where a function runs.
     * @param fn - The function an `inject()` call is in.
     * @returns The message to report, or null if the context may be there.
     */
    const contextGone = (fn: any): string | null => {
      const { parent } = fn

      // A function passed to another one: a callback that runs later, or one that runs in the context,
      // as the render of `component$`, the callback of `run()` and a lazy accessor of a library
      if (parent.type === 'CallExpression' && parent.arguments.includes(fn)) {
        return callsLater(parent)
          ? `\`inject()\` in the callback of \`${callLabel(parent)}\`: the callback runs later, outside the injection context, so \`inject()\` throws. Get the dependency ${getItEarlier} and use it in the callback.`
          : null
      }

      const handler = parent.type === 'Property' && parent.value === fn && !parent.computed
        ? propertyName(parent.key)
        : parent.type === 'JSXExpressionContainer' && parent.parent.type === 'JSXAttribute' && parent.parent.name.type === 'JSXIdentifier'
          ? parent.parent.name.name
          : null

      if (handler && HANDLER_NAME.test(handler)) {
        return `\`inject()\` in the handler \`${handler}\`: it runs on an event, outside the injection context, so \`inject()\` throws. Get the dependency ${getItEarlier} and use it in the handler.`
      }

      const name = functionName(fn)

      // A token factory and a helper named `name$`, which runs while the view is built, have the context.
      // A function without a name, as a method or a function returned, may run anywhere
      if (!name || name.endsWith('$')) {
        return null
      }

      if (jsx && COMPONENT_NAME.test(name)) {
        return `\`inject()\` in the component \`${name}\`: React and Preact render it outside the injection context, so \`inject()\` throws. Use \`useInject()\` from \`@nano_kit/react\` or \`@nano_kit/preact\` instead.`
      }

      if (react && HOOK_NAME.test(name) && !enclosingFunction(fn)) {
        return `\`inject()\` in the hook \`${name}\`: React and Preact call it while they render, outside the injection context, so \`inject()\` throws. Use \`useInject()\` from \`@nano_kit/react\` or \`@nano_kit/preact\` instead.`
      }

      if (enclosingFunction(fn)) {
        return `\`inject()\` in \`${name}\`, a function nested in a factory or a render: it runs when it is called, outside the injection context, so \`inject()\` throws. Get the dependency ${getItEarlier} and use it in \`${name}\`. If \`${name}\` runs while the view is built, name it with \`$\` at the end, like \`syncHead$\`.`
      }

      return null
    }
    let imports: KitImports
    let react = false

    return {
      Program(program) {
        imports = collectKitImports(program, context)
        react = isReactModule(program, filename)
      },
      CallExpression(node) {
        // With the context as the second argument, `inject()` works anywhere
        if (kitReference(node.callee, imports)?.name !== 'inject' || node.arguments.length !== 1) {
          return
        }

        let runner = findRunner(node)

        // The callback of an array method, as in `ids().map(id => inject(Users$))`, runs right away
        // as a part of the function around it, so the context is the one of that function
        while (isFunction(runner)) {
          if (node.range[0] >= firstAwait(runner)) {
            context.report({
              node,
              message: `\`inject()\` after \`await\`: the injection context is gone once the function suspends, so \`inject()\` throws. Get the dependency ${getItEarlier} before the first \`await\`.`
            })

            return
          }

          if (!isSyncArrayCallback(runner)) {
            break
          }

          runner = findRunner(runner)
        }

        if (!runner) {
          context.report({
            node,
            message: svelte
              ? '`inject()` at the top level of a Svelte script: Svelte sets no injection context of the kit, so `inject()` throws. Use `getInject()` from `@nano_kit/svelte` in a component.'
              : '`inject()` at the top level of a module: there is no injection context there, so `inject()` throws as the module loads. Call it in a token factory, or pass the injection context as the second argument.'
          })

          return
        }

        if (!isFunction(runner)) {
          return
        }

        const message = contextGone(runner)

        if (message) {
          context.report({
            node,
            message
          })
        }
      }
    }
  }
} satisfies Rule
