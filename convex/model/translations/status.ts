import { sha256 } from '@noble/hashes/sha2.js'
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js'
import { type Infer, v } from 'convex/values'

/**
 * What the owner said about one translated field: the hash of the Italian
 * source it was matched to (`sourceHash`) and of the text itself (`textHash`),
 * and whether it is a draft or reviewed. Hashes only detect change; nothing
 * here is secret, so a plain SHA-256 will do.
 */
export const translationMarkValidator = v.object({
  field: v.string(),
  sourceHash: v.string(),
  textHash: v.string(),
  state: v.union(v.literal('to-review'), v.literal('reviewed')),
})
export type TranslationMark = Infer<typeof translationMarkValidator>

/** Where a translated field stands (`toTranslationState`). */
export type TranslationState = 'missing' | 'to-review' | 'stale' | 'reviewed'

export function toTextHash(text: string): string {
  return bytesToHex(sha256(utf8ToBytes(text)))
}

/**
 * The state of one field of a translation (pure). A mark vouches for the
 * text only while the text is the one it was made for, so an edit after the
 * review is a draft again; and it vouches for the source only while the
 * Italian is the one it was matched to, so a changed source makes it stale.
 * A text with no mark, which is how a draft or an edit made anywhere in the
 * CMS looks, is to review.
 */
export function toTranslationState({
  source,
  text,
  mark,
}: {
  source: string
  text: string
  mark: TranslationMark | undefined
}): TranslationState {
  if (text.trim() === '') {
    return 'missing'
  }
  if (mark === undefined || mark.textHash !== toTextHash(text)) {
    return 'to-review'
  }
  if (mark.sourceHash !== toTextHash(source)) {
    return 'stale'
  }
  return mark.state
}
