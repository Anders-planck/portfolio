import { findMediaReferences } from '../media/references'
import type { Locale } from './locales'
import type { RuleContext } from './rulecontext'
import type { Snapshot } from './snapshot'

/**
 * The unreviewed-AI rule (configurable in Regole, blocks by default): no
 * text the AI assistant wrote ships before the owner reviews it (ADR 0006).
 * Today that is alt text marked `to-review` in a locale that shows the
 * image, and the fields the rule context lists as unreviewed (ticket 14
 * fills them). Same finding shape as `rules.ts`, without importing it (see
 * `numeralrule.ts`).
 */
export function unreviewedAiRule(snapshot: Snapshot, context: RuleContext) {
  const contentLocales = snapshot.content.map(({ locale }) => locale)
  const unreviewedAlts = findMediaReferences(snapshot).flatMap(
    ({ mediaId, field, locale }) => {
      const media = context.media.get(mediaId)
      const shownIn = locale === null ? contentLocales : [locale]
      return shownIn
        .filter((shown) => media?.unreviewedAltLocales.has(shown) === true)
        .map((shown) => ({ field, locale: shown }))
    },
  )
  const unreviewedFields = context.unreviewedAiFields
    .filter(
      ({ collection, key }) =>
        collection === snapshot.collection && key === snapshot.key,
    )
    .map(({ field, locale }) => ({ field, locale }))
  return [...unreviewedAlts, ...unreviewedFields].map(toFinding)
}

function toFinding({
  field,
  locale,
}: {
  field: string
  locale: Locale | null
}) {
  return {
    rule: 'unreviewed-ai' as const,
    severity: 'block' as const,
    field,
    locale,
    message: 'AI-written text nobody reviewed yet',
  }
}
