import { isFunction } from '@nano_kit/store'
import type { ReadValues } from '../utils.type.js'
import {
  $read,
  cached
} from '../utils.js'
import type {
  AnyFormat,
  Format,
  FormatInput,
  TextFormat,
  TextValues
} from './format.type.js'
import {
  type MessageWrapper,
  type Values,
  fill,
  getTemplate,
  markWrapper
} from './message.js'
import { raw } from './raw.js'

export type RichChunks<T> = (string | T)[]

/**
 * Function that renders a tag.
 * @param chunks - What is inside the tag, nothing for a self-closing one.
 * @param values - Values of the call, read from signals and accessors.
 * @param index - Number of the tag in the message, to tell it from the others, like in a `key` of React.
 */
export type RichTag<T, V = {}> = (chunks: RichChunks<T>, values: V, index: number) => T

export type RichTags<T, V = {}> = Record<string, RichTag<T, V>>

type RichFormat<F extends TextFormat, T> = F extends AnyFormat<(values: any) => unknown>
  ? Format<NonNullable<FormatInput<F>>, (values: TextValues<F>) => RichChunks<T>, (values: TextValues<F>) => RichChunks<T> | undefined>
  : Format<NonNullable<FormatInput<F>>, RichChunks<T>>

// Parts that a tag takes: the text before it, the closing slash, the name and the self-closing slash
const CLOSING = 1
const NAME = 2
const SELF_CLOSING = 3
const PARTS = 4
const splits = /* @__PURE__ */ new Map<string, string[]>()

/**
 * Render the tags of a text. Only a tag with a handler is one: of another only the text inside is kept.
 * The text is split before the values go in, so a value is never read as a tag.
 * @param text - Text with tags.
 * @param tags - Handlers of the tags.
 * @param toChunk - Function that fills a piece of the text.
 * @param values - Values of the call.
 * @returns The pieces of the text and what the handlers returned.
 */
function parse(
  text: string,
  tags: RichTags<unknown, unknown>,
  toChunk: (piece: string) => string,
  values: unknown
) {
  const parts = cached(splits, text, () => text.split(/<(\/?)([A-Za-z][\w.-]*)\s*(\/?)>/))
  const chunks: RichChunks<unknown> = []
  const opened: string[] = []
  const starts: number[] = []
  let index = 0

  for (let i = 0; i < parts.length; i += PARTS) {
    const piece = parts[i]
    const tag = parts[i + NAME]

    if (piece) {
      chunks.push(toChunk(piece))
    }

    if (tag && Object.hasOwn(tags, tag)) {
      const closing = parts[i + CLOSING]

      if (!closing) {
        starts[opened.push(tag) - 1] = chunks.length
      }

      if (closing || parts[i + SELF_CLOSING]) {
        const opening = opened.lastIndexOf(tag)

        if (opening >= 0) {
          // What has come since the opening tag goes inside, with the chunks of the tags left open in it
          opened.length = opening
          chunks.push(tags[tag](chunks.splice(starts[opening]), values, index++))
        }
      }
    }
  }

  // A tag left open is no tag, its chunks stay
  return chunks
}

/**
 * Create a format of a text with tags.
 * @param tags - Functions that render the tags by their names.
 * @returns Format that gives the pieces of the text and what the functions returned.
 */
export function rich<T = any>(
  tags: RichTags<T>
): Format<string, RichChunks<T>>

/**
 * Create a format of tags in the text of another format.
 * @param tags - Functions that render the tags by their names.
 * @param format - Format of the text, like `params`, `plural` or `match`.
 * @returns Format that gives a function of the values. Values are never read as tags.
 */
export function rich<T = any, F extends TextFormat = TextFormat>(
  tags: RichTags<T, ReadValues<TextValues<F>>>,
  format: F
): RichFormat<F, T>

/* @__NO_SIDE_EFFECTS__ */
export function rich(tags: RichTags<any, any>, format: AnyFormat<unknown> = raw()): AnyFormat<unknown> {
  return (input, locale) => {
    const message = format(input, locale)
    const render: MessageWrapper = (values: Values) => {
      const [text, formats] = getTemplate(message, values)

      return text === undefined || text === null
        ? undefined
        : parse(
          text,
          tags,
          piece => (formats ? fill(piece, formats, locale, values) : piece),
          $read(values)
        )
    }

    if (import.meta.env.DEV) {
      markWrapper(render, message)
    }

    return isFunction(message) ? render : render({})
  }
}
