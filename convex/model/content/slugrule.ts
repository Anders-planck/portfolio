import type { RuleName } from '../rules/names'
import { isSlug, type LocalizedSlug } from './localizedslug'
import type { RuleContext } from './rulecontext'
import type { Snapshot } from './snapshot'
import { toLocalizedSlugsOfSnapshot } from './snapshotslugs'

/**
 * The address the owner gives a project or a note in a language, written in
 * that language's copy (`seoSlug`, pure over the document and the keys and
 * slugs the context knows): a slug is lowercase words joined by hyphens, a
 * language holds it once per kind, and it never takes the address another
 * document already has (a project's key, a note's slug). Same finding shape
 * as `rules.ts`, without importing it (see `numeralrule.ts`).
 */

interface SlugFinding {
  rule: RuleName
  severity: 'block'
  field: string
  locale: LocalizedSlug['locale']
  message: string
}

function toBlock(
  rule: RuleName,
  entry: LocalizedSlug,
  message: string,
): SlugFinding {
  return {
    rule,
    severity: 'block',
    field: 'seoSlug',
    locale: entry.locale,
    message,
  }
}

/** Whether another document of the kind has `entry.slug` in the same language. */
function isHeldByAnotherDocument(
  entry: LocalizedSlug,
  context: RuleContext,
): boolean {
  return context.slugClaims.some(
    (claim) =>
      claim.kind === entry.kind &&
      claim.locale === entry.locale &&
      claim.slug === entry.slug &&
      claim.key !== entry.key,
  )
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
  context: RuleContext,
): SlugFinding[] {
  if (!isSlug(entry.slug)) {
    return [
      toBlock(
        'slug-address',
        entry,
        'A slug is lowercase words joined by hyphens, 2 to 64 characters',
      ),
    ]
  }
  return [
    ...(isHeldByAnotherDocument(entry, context)
      ? [
          toBlock(
            'slug-duplicate',
            entry,
            'Another document already has this address in this language',
          ),
        ]
      : []),
    ...(isTakenByAnotherDocument(entry, context)
      ? [
          toBlock(
            'slug-taken',
            entry,
            'Another document already has this address',
          ),
        ]
      : []),
  ]
}

export function slugRule(snapshot: Snapshot, context: RuleContext) {
  return toLocalizedSlugsOfSnapshot(snapshot).flatMap((entry) =>
    findEntryFindings(entry, context),
  )
}
