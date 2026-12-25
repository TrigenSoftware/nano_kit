import type { KitImports } from '../../utils/kit.ts'
import type { Rule } from '../../utils/rule.ts'
import {
  calleeName,
  firstAwait,
  isFunction,
  propertyName,
  walk
} from '../../utils/ast.ts'
import {
  COMPONENT_NAME,
  HOOK_NAME,
  SIGNAL_NAME,
  isJsxFile,
  isRender
} from '../../utils/conventions.ts'
import {
  CORE,
  collectKitImports,
  isFrom,
  kitReference
} from '../../utils/kit.ts'

const STORE = ['@nano_kit/store']
const PLATFORM = ['@nano_kit/platform-web']
const FORM = ['@nano_kit/form']
/**
 * Functions of the kit whose result tracks when called, a signal or an accessor, with the packages that export them.
 */
const FACTORIES = new Map<string, string[]>([
  ['signal', CORE],
  ['computed', CORE],
  ['mountable', CORE],
  ['selector', CORE],
  ['hydratable', STORE],
  ['stored', STORE],
  ['syncedStored', STORE],
  ['localStored', PLATFORM],
  ['sessionStored', PLATFORM],
  ['cookieStored', PLATFORM],
  ['syncedLocalStored', PLATFORM],
  ['syncedSessionStored', PLATFORM],
  ['syncedCookieStored', PLATFORM],
  ['mediaQuery', PLATFORM],
  ['fileUrl', PLATFORM],
  ['field', FORM],
  ['fieldset', FORM],
  ['values', FORM],
  ['changes', FORM],
  ['dirty', FORM],
  ['valid', FORM],
  ['passed', FORM],
  ['invalid', FORM],
  ['errors', FORM],
  ['failures', FORM]
])
/**
 * Tuples that the methods of a query client and of an intl context return, by position: `true` for a signal,
 * `false` for an action. The methods come from a client and are not imported, so they are known by their names.
 */
const METHOD_TUPLES = new Map<string, boolean[]>([
  ['query', [true, true, true, true]],
  ['mutation', [false, true, true, true]],
  ['operation', [false, true, true, true, true]],
  ['infinite', [false, true, true, true, true, true, true]],
  ['messages', [true, true, true]]
])
/**
 * The tuple of a location signal and the navigation, which `inject(LocationNavigation$)` gives too.
 */
const NAVIGATION = [true, false]
/**
 * Tuples that functions of the kit return, by position: `true` for a signal, `false` for an action,
 * `null` for the actions of a form, which come in an object.
 */
const KIT_TUPLES = new Map<string, (boolean | null)[]>([
  ['resolved', [true, true, true]],
  ['preserve', [true, true, true]],
  ['form', [null, true, true, true]],
  ['browserNavigation', NAVIGATION],
  ['virtualNavigation', NAVIGATION]
])
/**
 * Files of Svelte, which forbids the `$` prefix on its own names.
 */
const SVELTE_FILE = /\.svelte(?:\.[jt]s)?$/
/**
 * Nodes that carry an object literal on its way to where it goes: other literals around it and type assertions.
 */
const CARRIERS = new Set(['ObjectExpression', 'ArrayExpression', 'Property', 'SpreadElement', 'TSAsExpression', 'TSSatisfiesExpression'])
/**
 * Why a signal needs the `$`.
 */
const TRACKS = 'it subscribes whoever calls it, but the name has no `$` to tell readers and the lint rules of the kit so'
/**
 * Why an action must not have the `$`.
 */
const ACTS = 'it subscribes nobody, but the `$` says that a call to it does, and readers and the lint rules of the kit take its calls for reads'

/**
 * Tells whether the key of a property names a parameter of someone else's API: the object literal goes
 * straight into a call or into an attribute of JSX, so its author does not choose the key.
 * @param property - A property of an object literal.
 * @returns Whether the key belongs to the API the object goes to.
 */
function isArgumentKey(property: any): boolean {
  let node = property.parent

  while (CARRIERS.has(node.parent.type)) {
    node = node.parent
  }

  const { parent } = node

  return parent.type === 'JSXExpressionContainer'
    || ((parent.type === 'CallExpression' || parent.type === 'NewExpression') && parent.arguments.includes(node))
}

/**
 * Tells whether a function's name is the author's to choose and has no `$`: components and hooks are named
 * by their framework, and a name with `$` at either end is already reactive or a token.
 * @param name - The name of the function.
 * @returns Whether the rule checks the name.
 */
function isPlainName(name: string): boolean {
  return !name.startsWith('$')
    && !name.endsWith('$')
    && !COMPONENT_NAME.test(name)
    && !HOOK_NAME.test(name)
}

export default {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Require `$` at the start of the names of signals and of functions that read them, and no `$` on actions.',
      url: 'https://nano-kit.js.org/lint/store/reactive-naming'
    },
    schema: []
  },
  create(context) {
    // Svelte rejects a `$` at the start of a name, so its files rename signals
    if (SVELTE_FILE.test(context.filename)) {
      return {}
    }

    const jsx = isJsxFile(context.filename)
    /**
     * Names the file gives to signals, `$` or not: a call of one of them is a read.
     */
    const signals = new Set<string>()
    /**
     * Functions with a plain name of their own, checked for reads when the whole file is known.
     */
    const functions: {
      node: any
      name: string
      fn: any
    }[] = []
    /**
     * Finds the shape of the tuple a call returns.
     * @param call - A call expression.
     * @returns What the call is called in messages and its shape, or null for another call.
     */
    const tupleOf = (call: any): {
      label: string
      shape: (boolean | null)[]
    } | null => {
      const kit = kitReference(call.callee, imports)

      if (kit?.name === 'inject' && call.arguments[0] && kitReference(call.arguments[0], imports)?.name === 'LocationNavigation$') {
        return {
          label: 'inject(LocationNavigation$)',
          shape: NAVIGATION
        }
      }

      if (kit) {
        const shape = KIT_TUPLES.get(kit.name)

        return shape
          ? {
            label: `${kit.name}()`,
            shape
          }
          : null
      }

      const method = calleeName(call)
      const shape = method && METHOD_TUPLES.get(method)

      return shape
        ? {
          label: `${method}()`,
          shape
        }
        : null
    }
    /**
     * Finds the first read of a signal that a function makes itself before it first suspends: a call
     * without arguments of a name with `$`, as `$items()` or `cart.$items()`, or of a signal of the file.
     * A nested function, like the callback of `action()` or `untracked()`, reads on its own.
     * @param fn - The function.
     * @returns The call, or null if the function reads nothing that subscribes its caller.
     */
    const findRead = (fn: any): any => {
      const suspends = firstAwait(fn)
      let read: any = null

      walk(fn.body, (node) => {
        if (read || isFunction(node)) {
          return false
        }

        const name = node.type === 'CallExpression' && !node.arguments.length && node.range[0] < suspends
          ? calleeName(node)
          : null

        if (name && (SIGNAL_NAME.test(name) || (node.callee.type === 'Identifier' && signals.has(name)))) {
          read = node
        }
      })

      return read
    }
    /**
     * Tells whether a function is in the body of a component or a hook, as a handler of an event:
     * a callback of the view, which reads signals when it is called and is no action of a store.
     * @param fn - The function.
     * @returns Whether the outermost function around it renders.
     */
    const isInRender = (fn: any): boolean => {
      let outermost = null

      for (let node = fn.parent; node; node = node.parent) {
        if (isFunction(node)) {
          outermost = node
        }
      }

      return outermost !== null && isRender(outermost, jsx)
    }
    /**
     * Keeps a function with a name of its own for the check of its reads.
     * @param node - The node of the name: an identifier or a key.
     * @param fn - The function.
     */
    const keepFunction = (node: any, fn: any) => {
      const name = propertyName(node)

      if (name && isPlainName(name)) {
        functions.push({
          node,
          name,
          fn
        })
      }
    }
    /**
     * Checks the name of a variable that holds what a call returns: a signal, an action or a tuple.
     * @param id - The pattern of the variable.
     * @param call - The call expression.
     */
    const checkResult = (id: any, call: any) => {
      if (id.type === 'Identifier') {
        const kit = kitReference(call.callee, imports)
        const packages = kit && FACTORIES.get(kit.name)

        if (packages && isFrom(kit, packages)) {
          signals.add(id.name)

          if (!SIGNAL_NAME.test(id.name)) {
            context.report({
              node: id,
              message: `\`${id.name}\` holds the result of \`${kit.name}()\`: ${TRACKS}. Name it \`$${id.name}\`.`
            })
          }
        } else if (kit?.name === 'action' && isFrom(kit, CORE) && SIGNAL_NAME.test(id.name)) {
          context.report({
            node: id,
            message: `\`${id.name}\` holds an action: ${ACTS}. Name it \`${id.name.slice(1)}\`.`
          })
        }

        return
      }

      const tuple = id.type === 'ArrayPattern' ? tupleOf(call) : null

      tuple?.shape.forEach((reactive, index) => {
        const element = id.elements[index]

        if (element?.type !== 'Identifier' || reactive === null) {
          return
        }

        if (reactive) {
          signals.add(element.name)
        }

        if (reactive && !SIGNAL_NAME.test(element.name)) {
          context.report({
            node: element,
            message: `\`${element.name}\` is the signal at index ${index} of the tuple from \`${tuple.label}\`: ${TRACKS}. Name it \`$${element.name}\`.`
          })
        } else if (!reactive && SIGNAL_NAME.test(element.name)) {
          context.report({
            node: element,
            message: `\`${element.name}\` is the action at index ${index} of the tuple from \`${tuple.label}\`: ${ACTS}. Name it \`${element.name.slice(1)}\`.`
          })
        }
      })
    }
    let imports: KitImports

    return {
      Program(program) {
        imports = collectKitImports(program, context)
      },
      VariableDeclarator(node) {
        if (node.init?.type === 'CallExpression') {
          checkResult(node.id, node.init)
        } else if (node.id.type === 'Identifier' && isFunction(node.init)) {
          keepFunction(node.id, node.init)
        }
      },
      FunctionDeclaration(node) {
        if (node.id) {
          keepFunction(node.id, node)
        }
      },
      MethodDefinition(node) {
        // An overload signature has no body to read in
        if (node.kind === 'method' && !node.computed && isFunction(node.value)) {
          keepFunction(node.key, node.value)
        }
      },
      PropertyDefinition(node) {
        if (!node.computed && isFunction(node.value)) {
          keepFunction(node.key, node.value)
        }
      },
      Property(node) {
        if (node.computed || node.kind !== 'init') {
          return
        }

        const key = propertyName(node.key)
        const kit = node.value.type === 'CallExpression' ? kitReference(node.value.callee, imports) : null

        // A field of a form structure is a signal, and the values of the form drop the `$` of its key
        if (key && !key.startsWith('$') && (kit?.name === 'field' || kit?.name === 'fieldset') && isFrom(kit, FORM)) {
          context.report({
            node: node.key,
            message: `The key \`${key}\` holds a field of a form structure, a signal, but has no \`$\` to tell readers and the lint rules of the kit so. The values of the form drop the \`$\` from the keys, so \`$${key}\` still reaches the handler as \`${key}\`. Name the key \`$${key}\`.`
          })
        }

        if (isFunction(node.value) && !isArgumentKey(node)) {
          keepFunction(node.key, node.value)
        }
      },
      'Program:exit'() {
        for (const { node, name, fn } of functions) {
          const read = isInRender(fn) ? null : findRead(fn)

          if (read) {
            const signal = context.sourceCode.getText(read.callee)

            context.report({
              node,
              message: `\`${name}\` calls \`${signal}()\` itself, so whoever calls \`${name}\` subscribes to \`${signal}\`, which the name hides. If it gives a value derived from signals, name it \`$${name}\`; if it is an action, wrap it in \`action()\`, which reads without tracking.`
            })
          }
        }
      }
    }
  }
} satisfies Rule
