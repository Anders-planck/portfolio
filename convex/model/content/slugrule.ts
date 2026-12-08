import { isSlug, type LocalizedSlug } from './localizedslug'
import type { RuleContext } from './rulecontext'
import type { Snapshot } from './snapshot'

/**
 * The addresses the owner gives a project or a note in a language (pure over
 * the settings and the keys the context knows): a slug is lowercase words
 * joined by hyphens, a language holds it once per kind and one address per
 * document, and it never takes the address another document already has
 * (a project's key, a note's slug). Same finding shape as `rules.ts`,
 * without importing it (see `numeralrule.ts`).
 */

interface SlugFinding {
  rule: string
  severity: 'block'
  field: string
  locale: LocalizedSlug['locale']
  message: string
}

function toBlock(
  rule: string,
  position: number,
  entry: LocalizedSlug,
  message: string,
): SlugFinding {
  return {
    rule,
    severity: 'block',
    field: `localizedSlugs.${String(position)}.slug`,
    locale: entry.locale,
    message,
  }
}

/** Whether another document of the kind already has `entry.slug` as its own address. */
function isTakenByAnotherDocument(
  entry: LocalizedSlug,
  context: RuleContext,
): boolean {
  if (entry.kind === 'project') {
    return entry.slug !== entry.key && context.shownProjectKeys.has(entry.slug)
  }
  return context.noteSlugClaims.some(
    ({ slug }) => slug === entry.slug && slug !== entry.key,
  )
}

function findEntryFindings(
  entry: LocalizedSlug,
  position: number,
  entries: readonly LocalizedSlug[],
  context: RuleContext,
): SlugFinding[] {
  if (!isSlug(entry.slug)) {
    return [
      toBlock(
        'slug-address',
        position,
        entry,
        'A slug is lowercase words joined by hyphens, 2 to 64 characters',
      ),
    ]
  }
  const earlier = entries.slice(0, position)
  return [
    ...(earlier.some(
      ({ kind, locale, slug }) =>
        kind === entry.kind && locale === entry.locale && slug === entry.slug,
    )
      ? [
          toBlock(
            'slug-duplicate',
            position,
            entry,
            'Another document already has this address in this language',
          ),
        ]
      : []),
    ...(earlier.some(
      ({ kind, key, locale }) =>
        kind === entry.kind && key === entry.key && locale === entry.locale,
    )
      ? [
          toBlock(
            'slug-repeated',
            position,
            entry,
            'This document already has an address in this language',
          ),
        ]
      : []),
    ...(isTakenByAnotherDocument(entry, context)
      ? [
          toBlock(
            'slug-taken',
            position,
            entry,
            'Another document already has this address',
          ),
        ]
      : []),
  ]
}

export function slugRule(snapshot: Snapshot, context: RuleContext) {
  if (snapshot.collection !== 'siteSettings') {
    return []
  }
  const entries = snapshot.fields.localizedSlugs
  return entries.flatMap((entry, position) =>
    findEntryFindings(entry, position, entries, context),
  )
}
