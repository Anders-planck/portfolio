import type { AiMode } from '../../features/ai-assist/ai-assist-types'

/** What the assistant offers beside a prose field of a project. */
export const PROSE_MODES: readonly AiMode[] = [
  'rewrite',
  'shorten',
  'clarity',
  'verify-claims',
]

/** For the longer chapters, where repetitions are worth finding. */
export const CHAPTER_MODES: readonly AiMode[] = [...PROSE_MODES, 'repetitions']

export const SEO_TITLE_MODES: readonly AiMode[] = ['seo-title']
export const SEO_DESCRIPTION_MODES: readonly AiMode[] = ['seo-description']
