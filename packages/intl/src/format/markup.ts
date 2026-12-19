import type { ReadValues } from '../utils.type.js'
import type {
  AnyFormat,
  Format,
  FormatInput,
  TextFormat,
  TextValues
} from './format.type.js'
import {
  type RichTags,
  rich
} from './rich.js'
import { transform } from './string.js'

/**
 * Function that renders a tag to a text.
 * @param text - Text inside the tag, empty for a self-closing one.
 * @param values - Values of the call, read from signals and accessors.
 * @param index - Number of the tag in the message, to tell it from the others.
 */
export type MarkupTag<V = {}> = (text: string, values: V, index: number) => string

export type MarkupTags<V = {}> = Record<string, MarkupTag<V>>

type MarkupFormat<F extends TextFormat> = F extends AnyFormat<(values: any) => unknown>
  ? Format<NonNullable<FormatInput<F>>, (values: TextValues<F>) => string, (values: TextValues<F>) => string | undefined>
  : Format<NonNullable<FormatInput<F>>, string>

/**
 * Create a format that renders the tags of a text to a text.
 * @param tags - Functions that render the tags by their names.
 * @returns Format that gives the text.
 */
export function markup(
  tags: MarkupTags
): Format<string, string>

/**
 * Create a format that renders the tags in the text of another format to a text.
 * @param tags - Functions that render the tags by their names.
 * @param format - Format of the text, like `params`, `plural` or `match`.
 * @returns Format that gives a function of the values. Values are never read as tags.
 */
export function markup<F extends TextFormat>(
  tags: MarkupTags<ReadValues<TextValues<F>>>,
  format: F
): MarkupFormat<F>

/* @__NO_SIDE_EFFECTS__ */
export function markup(tags: MarkupTags<any>, format?: TextFormat): AnyFormat<unknown> {
  const richTags: RichTags<string, any> = {}

  for (const tag in tags) {
    richTags[tag] = (chunks, values, index) => tags[tag](chunks.join(''), values, index)
  }

  return transform(rich(richTags, format!), chunks => (chunks as unknown as string[]).join(''))
}
