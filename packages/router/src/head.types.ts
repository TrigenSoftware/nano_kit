import type {
  Signalish,
  EmptyValue
} from '@nano_kit/store'

export type LinkRel =
  | 'alternate'
  | 'author'
  | 'canonical'
  | 'dns-prefetch'
  | 'external'
  | 'help'
  | 'icon'
  | 'license'
  | 'manifest'
  | 'modulepreload'
  | 'next'
  | 'nofollow'
  | 'noopener'
  | 'noreferrer'
  | 'opener'
  | 'pingback'
  | 'preconnect'
  | 'prefetch'
  | 'preload'
  | 'prev'
  | 'search'
  | 'stylesheet'
  | 'tag'
  | string & {}

export type LinkAs =
  | 'audio'
  | 'document'
  | 'embed'
  | 'fetch'
  | 'font'
  | 'image'
  | 'object'
  | 'script'
  | 'style'
  | 'track'
  | 'video'
  | 'worker'

export type CrossOrigin = 'anonymous' | 'use-credentials'

export type ReferrerPolicy =
  | 'no-referrer'
  | 'no-referrer-when-downgrade'
  | 'origin'
  | 'origin-when-cross-origin'
  | 'same-origin'
  | 'strict-origin'
  | 'strict-origin-when-cross-origin'
  | 'unsafe-url'

export type FetchPriority = 'high' | 'low' | 'auto'

export interface LinkTagProps {
  href?: Signalish<string | EmptyValue>
  media?: Signalish<string | EmptyValue>
  disabled?: Signalish<boolean | EmptyValue>
  title?: Signalish<string | EmptyValue>
  rel?: LinkRel | EmptyValue
  as?: LinkAs | EmptyValue
  type?: string | EmptyValue
  hrefLang?: string | EmptyValue
  sizes?: string | EmptyValue
  imageSrcSet?: string | EmptyValue
  imageSizes?: string | EmptyValue
  crossOrigin?: CrossOrigin | EmptyValue
  referrerPolicy?: ReferrerPolicy | EmptyValue
  integrity?: string | EmptyValue
  blocking?: 'render' | EmptyValue
  fetchPriority?: FetchPriority | EmptyValue
}

export type ScriptType =
  | 'module'
  | 'importmap'
  | 'application/json'
  | 'text/javascript'
  | 'application/ld+json'
  | (string & {})

export interface ScriptTagProps {
  src?: string | EmptyValue
  type?: ScriptType | EmptyValue
  async?: boolean | EmptyValue
  defer?: boolean | EmptyValue
  noModule?: boolean | EmptyValue
  crossOrigin?: CrossOrigin | EmptyValue
  integrity?: string | EmptyValue
  referrerPolicy?: ReferrerPolicy | EmptyValue
  fetchPriority?: FetchPriority | EmptyValue
  code?: string | EmptyValue
}

export interface MetaTagProps {
  content?: Signalish<string | EmptyValue>
  media?: Signalish<string | EmptyValue>
  charSet?: string | EmptyValue
  name?: string | EmptyValue
  httpEquiv?: string | EmptyValue
  property?: string | EmptyValue
  scheme?: string | EmptyValue
}

export type LangValue = Signalish<string | EmptyValue>

export type Dir = 'ltr' | 'rtl' | 'auto'

export type DirValue = Signalish<Dir | EmptyValue>

export type TitleValue = Signalish<string | EmptyValue>

/**
 * What a head descriptor has put into the document: an element of the head, or a property of the document.
 */
export interface HeadElement {
  isEqualNode?(node: Node): boolean
  remove(): void
}

interface GenericHeadDescriptor {
  /**
   * Puts the tag into the document and keeps it up to date while the effect it runs in lives.
   * @param head - What the current page has put so far, to add to.
   * @param prevHead - What the previous page has put, or what the document came with, to take the same from.
   */
  start(
    head: HeadElement[],
    prevHead: HeadElement[]
  ): void
}

export interface LinkTagDescriptor extends GenericHeadDescriptor {
  tag: 'link'
  props: LinkTagProps
}

export interface ScriptTagDescriptor extends GenericHeadDescriptor {
  tag: 'script'
  props: ScriptTagProps
}

export interface MetaTagDescriptor extends GenericHeadDescriptor {
  tag: 'meta'
  props: MetaTagProps
}

export type HeadTagDescriptor = LinkTagDescriptor | ScriptTagDescriptor | MetaTagDescriptor

export interface TitlePropertyDescriptor extends GenericHeadDescriptor {
  tag: 'title'
  value: TitleValue
}

export interface LangPropertyDescriptor extends GenericHeadDescriptor {
  tag: 'lang'
  value: LangValue
}

export interface DirPropertyDescriptor extends GenericHeadDescriptor {
  tag: 'dir'
  value: DirValue
}

export type HeadPropertyDescriptor = TitlePropertyDescriptor | LangPropertyDescriptor | DirPropertyDescriptor

export type HeadDescriptor = HeadTagDescriptor | HeadPropertyDescriptor
