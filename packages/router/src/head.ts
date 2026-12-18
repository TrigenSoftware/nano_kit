import {
  type Accessor,
  type InjectionContext,
  type EmptyValue,
  type ReadableSignal,
  type Signalish,
  computed,
  effect,
  inject,
  untracked,
  $get,
  get,
  subscribeAny,
  isEmptyOrFalse,
  isFunction
} from '@nano_kit/store'
import type {
  ComposedPageRef,
  PageRef
} from './router.types.js'
import type {
  TitleValue,
  LangValue,
  DirValue,
  LinkTagProps,
  MetaTagProps,
  ScriptTagProps,
  HeadElement,
  HeadDescriptor,
  HeadTagDescriptor,
  HeadPropertyDescriptor,
  LinkTagDescriptor,
  ScriptTagDescriptor,
  MetaTagDescriptor,
  TitlePropertyDescriptor,
  LangPropertyDescriptor,
  DirPropertyDescriptor
} from './head.types.js'

export type * from './head.types.js'

type HeadTagPropValue = string | boolean | EmptyValue

// What stands for `title`, `lang` and `dir` among the elements of the head
const properties: Record<string, HeadElement> = {}

function startProperty(
  this: HeadPropertyDescriptor,
  head: HeadElement[]
) {
  const { tag } = this
  const target = (tag === 'title' ? document : document.documentElement) as Record<typeof tag, string>

  subscribeAny<string | EmptyValue>(this.value, (value) => {
    target[tag] = value || ''
  })

  head.push(properties[tag] ??= {
    remove() {
      target[tag] = ''
    }
  })
}

/**
 * Creates a head descriptor for the title element.
 * @param $value - Title value or accessor.
 * @returns Title head descriptor.
 */
/* @__NO_SIDE_EFFECTS__ */
export function title($value: TitleValue): TitlePropertyDescriptor {
  return {
    tag: 'title',
    value: $value,
    start: startProperty
  }
}

/**
 * Creates a head descriptor for the lang attribute on the html element.
 * @param $value - Language value or accessor.
 * @returns Lang head descriptor.
 */
/* @__NO_SIDE_EFFECTS__ */
export function lang($value: LangValue): LangPropertyDescriptor {
  return {
    tag: 'lang',
    value: $value,
    start: startProperty
  }
}

/**
 * Creates a head descriptor for the dir attribute on the html element.
 * @param $value - Direction value or accessor.
 * @returns Dir head descriptor.
 */
/* @__NO_SIDE_EFFECTS__ */
export function dir($value: DirValue): DirPropertyDescriptor {
  return {
    tag: 'dir',
    value: $value,
    start: startProperty
  }
}

/**
 * Converts a head descriptor prop name to its HTML attribute name.
 * @param prop - Prop name, such as `httpEquiv` or `crossOrigin`.
 * @returns The attribute name, such as `http-equiv` or `crossorigin`.
 */
/* @__NO_SIDE_EFFECTS__ */
export function toHtmlAttribute(prop: string) {
  return prop === 'httpEquiv' ? 'http-equiv' : prop.toLowerCase()
}

function setProp(element: HTMLElement, prop: string, value: HeadTagPropValue) {
  const name = toHtmlAttribute(prop)

  // `false` leaves a boolean attribute out: the browser reads any value of it as on
  if (isEmptyOrFalse(value)) {
    element.removeAttribute(name)
  } else if (prop === 'code') {
    element.textContent = value as string
  } else if (element.getAttribute(name) !== `${value}`) {
    element.setAttribute(name, `${value}`)
  }
}

function startElement(
  this: HeadTagDescriptor,
  head: HeadElement[],
  prevHead: HeadElement[]
) {
  const props = Object.entries(this.props) as [string, Signalish<HeadTagPropValue>][]
  const declared = document.createElement(this.tag)
  const isDeclared = (element: HeadElement) => element.isEqualNode?.(declared)

  props.forEach(([prop, value]) => setProp(declared, prop, get(value)))

  // The same tag of a page and its layout goes to the head once
  if (!head.some(isDeclared)) {
    const element = (prevHead.find(isDeclared) || document.head.appendChild(declared)) as HTMLElement

    props.forEach(([prop, $value]) => isFunction($value) && subscribeAny($value, value => setProp(element, prop, value)))
    head.push(element)
  }
}

/**
 * Creates a head descriptor for a link element.
 * @param props - Link properties including href and other attributes.
 * @returns Link head descriptor.
 */
/* @__NO_SIDE_EFFECTS__ */
export function link(props: LinkTagProps): LinkTagDescriptor {
  return {
    tag: 'link',
    props,
    start: startElement
  }
}

/**
 * Creates a head descriptor for a meta element.
 * @param props - Meta properties including name, content, and other attributes.
 * @returns Meta head descriptor.
 */
/* @__NO_SIDE_EFFECTS__ */
export function meta(props: MetaTagProps): MetaTagDescriptor {
  return {
    tag: 'meta',
    props,
    start: startElement
  }
}

/**
 * Creates a head descriptor for a script element.
 * @param props - Script properties including src, code, and other attributes.
 * @returns Script head descriptor.
 */
/* @__NO_SIDE_EFFECTS__ */
export function script(props: ScriptTagProps): ScriptTagDescriptor {
  return {
    tag: 'script',
    props,
    start: startElement
  }
}

function headKey(tag: HeadDescriptor) {
  const props = (tag as MetaTagDescriptor).props

  // Of the tags, only `meta` has these props.
  // The space keeps `title`, `lang` and `dir` apart from a `meta` named so
  return props
    ? props.name || props.property
    : `${tag.tag} `
}

/**
 * Joins the head of a layout with the head of what it wraps.
 * A `title`, `lang`, `dir` or `meta` of the inner head replaces the layout's ones of the same kind:
 * `meta` is told apart by its `name` or `property`. Tags repeated within one head are all kept.
 * @param outer - Head descriptors of the layout.
 * @param inner - Head descriptors of the page, or of the layouts and the page inside.
 * @returns Head descriptors of the layout that are not replaced, then the inner ones.
 */
/* @__NO_SIDE_EFFECTS__ */
export function mergeHead(
  outer: HeadDescriptor[],
  inner: HeadDescriptor[]
): HeadDescriptor[] {
  const keys: unknown[] = inner.map(headKey)

  // A tag without a key is looked up as `0`, which no key is, so it always stays
  return [...outer.filter(tag => !keys.includes(headKey(tag) || 0)), ...inner]
}

function $getHeadDescriptors(
  page: ComposedPageRef<unknown> | null | undefined,
  context: InjectionContext | undefined
): HeadDescriptor[] {
  return page
    ? mergeHead(
      page.Head$
        ? context
          ? inject(page.Head$, context)
          : page.Head$()
        : [],
      $getHeadDescriptors(page.r, context)
    )
    : []
}

/**
 * Synchronizes the head of the document with the head descriptors provided by the current page.
 * @param $page - Accessor for the current page reference.
 * @param context - Optional injection context to resolve head factories.
 * @returns Effect cleanup function to stop synchronization.
 */
export function syncHead(
  $page: Accessor<PageRef<unknown> | null>,
  context?: InjectionContext
) {
  let current: HeadElement[] | undefined

  return effect(() => {
    const page = $page()
    const prev = current || [...document.head.children]
    const next: HeadElement[] = []

    untracked(() => $getHeadDescriptors(page, context)).forEach(tag => tag.start(next, prev))
    current?.forEach(element => next.includes(element) || element.remove())
    current = next
  })
}

/**
 * Creates a signal of the current page title: the value of the first title descriptor in the head of the page, its own before its layouts'.
 * @param $page - Accessor for the current page reference.
 * @param context - Optional injection context to resolve head factories.
 * @returns Signal of the title, or of an empty string while the head has none.
 */
/* @__NO_SIDE_EFFECTS__ */
export function pageTitle(
  $page: Accessor<PageRef<unknown> | null>,
  context?: InjectionContext
): ReadableSignal<string> {
  return computed(() => {
    const page = $page()
    const descriptor = untracked(() => $getHeadDescriptors(page, context))
      .find((tag): tag is TitlePropertyDescriptor => tag.tag === 'title')

    return (descriptor && $get(descriptor.value)) || ''
  })
}
