import { type Infer, v } from 'convex/values'

/**
 * What the assistant can be asked (PLAN "AI assistant", ADR 0006), and for
 * each ask the model, the cap on what it may write, and where it may be
 * asked (pure). Rewriting and translation use Claude Sonnet 5.5; alt text
 * and SEO use Claude Haiku 5.5.
 */

export const aiModeValidator = v.union(
  v.literal('rewrite'),
  v.literal('shorten'),
  v.literal('verify-claims'),
  v.literal('clarity'),
  v.literal('title'),
  v.literal('repetitions'),
  v.literal('translate'),
  v.literal('alt-text'),
  v.literal('seo-title'),
  v.literal('seo-description'),
)
export type AiMode = Infer<typeof aiModeValidator>

export const AI_MODEL_IDS = {
  sonnet: 'claude-sonnet-5-5',
  haiku: 'claude-haiku-5-5',
} as const
export type AiModelId = (typeof AI_MODEL_IDS)[keyof typeof AI_MODEL_IDS]

export const aiModelValidator = v.union(
  v.literal(AI_MODEL_IDS.sonnet),
  v.literal(AI_MODEL_IDS.haiku),
)

/** A page title or a search result description stops being read past these. */
export const MAX_SEO_TITLE_LENGTH = 60
export const MAX_SEO_DESCRIPTION_LENGTH = 155

/** Same cap as the alt text the owner writes (`model/media/alts.ts`). */
export const MAX_AI_ALT_LENGTH = 300

interface AiModeSpec {
  model: AiModelId
  /** The per-request cap on what the model may write (server side). */
  maxOutputTokens: number
  /** The longest text the proposal may be; null when only the token cap applies. */
  maxLength: number | null
  /** What the text is about, for the prompt. */
  task: string
}

export const AI_MODE_SPECS: Readonly<Record<AiMode, AiModeSpec>> = {
  rewrite: {
    model: AI_MODEL_IDS.sonnet,
    maxOutputTokens: 4000,
    maxLength: null,
    task: 'Rewrite the text so it is more concrete and direct. Keep its meaning, tone and every fact; add none.',
  },
  shorten: {
    model: AI_MODEL_IDS.sonnet,
    maxOutputTokens: 2000,
    maxLength: null,
    task: 'Shorten the text to its essentials, ideally one line. Keep every fact that remains; add none.',
  },
  'verify-claims': {
    model: AI_MODEL_IDS.sonnet,
    maxOutputTokens: 4000,
    maxLength: null,
    task: 'Find the claims in the text that a reader could not verify from public sources. Return the text with each such claim made precise or softened, and list them in the rationale. Never invent evidence.',
  },
  clarity: {
    model: AI_MODEL_IDS.sonnet,
    maxOutputTokens: 8000,
    maxLength: null,
    task: 'Make the text clearer: shorter sentences, no needless jargon. Keep its meaning and the author’s tone.',
  },
  title: {
    model: AI_MODEL_IDS.sonnet,
    maxOutputTokens: 1000,
    maxLength: MAX_SEO_TITLE_LENGTH,
    task: 'Propose one title for this text. It must say what the text is about.',
  },
  repetitions: {
    model: AI_MODEL_IDS.sonnet,
    maxOutputTokens: 8000,
    maxLength: null,
    task: 'Remove repeated words and ideas. Keep the meaning and the order; list what you changed in the rationale.',
  },
  translate: {
    model: AI_MODEL_IDS.sonnet,
    maxOutputTokens: 8000,
    maxLength: null,
    task: 'Translate the Italian text into the target language, keeping the tone, the structure and every metric reference exactly as written.',
  },
  'alt-text': {
    model: AI_MODEL_IDS.haiku,
    maxOutputTokens: 600,
    maxLength: MAX_AI_ALT_LENGTH,
    task: 'Describe the image for someone using a screen reader. Say what it shows; do not quote figures or read numbers.',
  },
  'seo-title': {
    model: AI_MODEL_IDS.haiku,
    maxOutputTokens: 400,
    maxLength: MAX_SEO_TITLE_LENGTH,
    task: 'Write the title search engines and link previews show for this page.',
  },
  'seo-description': {
    model: AI_MODEL_IDS.haiku,
    maxOutputTokens: 600,
    maxLength: MAX_SEO_DESCRIPTION_LENGTH,
    task: 'Write the description search engines show for this page.',
  },
}

/** The modes whose proposal is a translation, so it is marked "da rivedere". */
export function isTranslationMode(mode: AiMode): boolean {
  return mode === 'translate'
}
