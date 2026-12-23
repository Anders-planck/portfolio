import type { RuleName } from '../rules/names'
import type { Locale } from './locales'
import {
  SEO_ADVISED_LENGTH,
  SEO_PAGES,
  SEO_TEMPLATE_PAGES,
  SEO_TITLE_PLACEHOLDER,
  type SeoPage,
  SITE_SECTIONS,
} from './sitesettings'
import type { Snapshot } from './snapshot'

/**
 * What the owner writes for search results and shares (pure): one line of
 * text, no braces except the one `{title}` a template page (a project, a
 * note) may hold, and a length that reads well (a warning, not a stop).
 * The menu keeps each section once. Same finding shape as `rules.ts`,
 * without importing it (see `numeralrule.ts`).
 */

interface SeoFinding {
  rule: RuleName
  severity: 'block' | 'warn'
  field: string
  locale: Locale | null
  message: string
}

const LAST_C0_CONTROL_CODE = 0x1f
const DELETE_CODE = 0x7f

/** A line break or another control character: it would break a tag or a header. */
function hasControlCharacter(text: string): boolean {
  return Array.from(text, (character) => character.codePointAt(0) ?? 0).some(
    (code) => code <= LAST_C0_CONTROL_CODE || code === DELETE_CODE,
  )
}

function toFinding(
  rule: RuleName,
  severity: SeoFinding['severity'],
  { page, part, locale }: { page: string; part: string; locale: Locale },
  message: string,
): SeoFinding {
  return { rule, severity, field: `seo.${page}.${part}`, locale, message }
}

function hasStrayBraces(title: string, page: SeoPage): boolean {
  const withoutPlaceholder = SEO_TEMPLATE_PAGES.includes(page)
    ? title.replaceAll(SEO_TITLE_PLACEHOLDER, '')
    : title
  return /[{}]/.test(withoutPlaceholder)
}

function findTextFindings(
  text: string,
  at: { page: SeoPage; part: 'title' | 'description'; locale: Locale },
): SeoFinding[] {
  const advised = SEO_ADVISED_LENGTH[at.part]
  return [
    ...(hasControlCharacter(text)
      ? [toFinding('seo-single-line', 'block', at, 'Write it on one line')]
      : []),
    ...(at.part === 'title' && hasStrayBraces(text, at.page)
      ? [
          toFinding(
            'seo-placeholder',
            'block',
            at,
            'Only a project or note title may hold {title}, and no other braces',
          ),
        ]
      : []),
    ...(text.length > advised
      ? [
          toFinding(
            'seo-length',
            'warn',
            at,
            `Longer than ${String(advised)} characters: search results cut it`,
          ),
        ]
      : []),
  ]
}

function findMenuFindings(snapshot: Snapshot): SeoFinding[] {
  if (snapshot.collection !== 'siteSettings') {
    return []
  }
  const { menu } = snapshot.fields
  const isComplete = SITE_SECTIONS.every(
    (section) => menu.filter((entry) => entry.section === section).length === 1,
  )
  return isComplete && menu.length === SITE_SECTIONS.length
    ? []
    : [
        {
          rule: 'site-menu',
          severity: 'block',
          field: 'menu',
          locale: null,
          message: 'The menu holds each section once',
        },
      ]
}

export function seoRule(snapshot: Snapshot): SeoFinding[] {
  if (snapshot.collection !== 'siteSettings') {
    return []
  }
  return [
    ...findMenuFindings(snapshot),
    ...snapshot.content.flatMap(({ locale, seo }) =>
      SEO_PAGES.flatMap((page) => [
        ...findTextFindings(seo[page].title, { page, part: 'title', locale }),
        ...findTextFindings(seo[page].description, {
          page,
          part: 'description',
          locale,
        }),
      ]),
    ),
  ]
}
