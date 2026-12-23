import type { SeoPageKey } from '../../entities/site-settings/site-settings-draft'

/** The pages of the SEO table, in the order of the mockup. */
export const SEO_PAGES: readonly SeoPageKey[] = [
  'home',
  'projects',
  'project',
  'careerPath',
  'notes',
  'note',
  'notFound',
]

/** A document's own title for each template, to preview the template with. */
export type SeoExamples = Partial<Record<SeoPageKey, string>>

/** The pages with published words the assistant can write from. */
export const ASSISTED_PAGES: readonly SeoPageKey[] = [
  'home',
  'projects',
  'careerPath',
  'notes',
]

/** What each page says while the owner writes nothing (never stored). */
export type BuiltInSeo = Record<
  SeoPageKey,
  { title: string; description: string }
>

/** The Media images an Open Graph image can be, as the Media read stands. */
export type ImageChoices =
  | { kind: 'loading' }
  | { kind: 'failed' }
  | {
      kind: 'ready'
      choices: readonly { mediaId: string; fileName: string }[]
    }

/** One SEO text the assistant may be asked to write, for the screen above. */
export interface SeoAssistRequest {
  page: SeoPageKey
  part: 'title' | 'description'
  currentText: string
  onApply: (text: string) => void
}
