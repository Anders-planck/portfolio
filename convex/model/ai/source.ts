import type { Locale } from '../content/locales'
import type { AiMode } from './modes'

/**
 * Where each ask may be made and which text the assistant works from (pure).
 * It works from the owner's own words in Convex, never from anywhere else.
 */

/** The part of a target these rules read. */
export type ModeTarget =
  | { kind: 'field'; field: string; locale: Locale }
  | { kind: 'media-alt'; locale: Locale }

/** The copy of a page an SEO text is written from, in reading order. */
const PAGE_COPY_FIELDS = ['title', 'subtitle', 'line', 'summary', 'problem']

/** What a title is proposed from: the copy under it. */
const TITLE_SOURCE_FIELDS = ['summary', 'subtitle', 'line', 'problem', 'body']

const SEO_FIELD_OF_MODE: Partial<Record<AiMode, string>> = {
  'seo-title': 'seoTitle',
  'seo-description': 'seoDescription',
}

/** A page's SEO text in the site settings: `seo.notes.description`. */
const SITE_SEO_FIELD = /^seo\.(\w+)\.(title|description)$/

/** The page and text a site settings field names, or null. */
export function toSiteSeoField(field: string) {
  const [, page, part] = SITE_SEO_FIELD.exec(field) ?? []
  return page === undefined || part === undefined ? null : { page, part }
}

/** A document's own SEO field, or a page's in the site settings. */
function isSeoFieldOf(
  mode: 'seo-title' | 'seo-description',
  field: string,
): boolean {
  return (
    field === SEO_FIELD_OF_MODE[mode] ||
    mode === `seo-${toSiteSeoField(field)?.part ?? ''}`
  )
}

export function isModeAllowedAt(mode: AiMode, target: ModeTarget): boolean {
  if (target.kind === 'media-alt') {
    return mode === 'alt-text'
  }
  switch (mode) {
    case 'alt-text':
      return false
    case 'translate':
      return target.locale !== 'it'
    case 'seo-title':
    case 'seo-description':
      return isSeoFieldOf(mode, target.field)
    case 'title':
      return target.field === 'title'
    case 'rewrite':
    case 'shorten':
    case 'verify-claims':
    case 'clarity':
    case 'repetitions':
      return true
  }
}

export interface SourceRequest {
  mode: AiMode
  field: string
  locale: Locale
  /** The texts of the locale, by field path. */
  texts: ReadonlyMap<string, string>
  /** The texts of the Italian, by field path. */
  italianTexts: ReadonlyMap<string, string>
}

/** The locale's text of a field, or the Italian one while it has none. */
function readFieldByFieldFallback(
  field: string,
  { texts, italianTexts }: SourceRequest,
): string {
  const own = texts.get(field)
  return own !== undefined && own.trim() !== ''
    ? own
    : (italianTexts.get(field) ?? '')
}

function joinCopy(fields: readonly string[], request: SourceRequest): string {
  return fields
    .map((field) => readFieldByFieldFallback(field, request))
    .filter((text) => text.trim() !== '')
    .join('\n')
}

/** The text a run starts from; empty when there is nothing to work on. */
export function toSourceText(request: SourceRequest): string {
  const { mode, field, texts, italianTexts } = request
  switch (mode) {
    case 'translate':
      return italianTexts.get(field) ?? ''
    case 'seo-title':
    case 'seo-description':
      return joinCopy(PAGE_COPY_FIELDS, request)
    case 'title':
      return joinCopy(TITLE_SOURCE_FIELDS, request)
    case 'alt-text':
      return ''
    default:
      return texts.get(field) ?? ''
  }
}
