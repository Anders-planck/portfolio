import { type Infer, v } from 'convex/values'

import { noteRule } from '../notes/noterule'
import { applyRuleSettings } from '../rules/apply'
import { severityValidator } from '../rules/catalog'
import type { RuleName } from '../rules/names'
import { unreviewedAiRule } from './aireviewrule'
import { projectAiSectionRule } from './aisectionrule'
import { appearanceRule } from './appearancerule'
import { chapterTitleRule } from './chaptertitlerule'
import { hrefRule } from './hrefrule'
import { imageWeightRule } from './imageweightrule'
import { localeValidator } from './locales'
import { mediaRule } from './mediarule'
import { milestoneFaceRule, milestoneNameRule } from './milestonerule'
import { numeralRule } from './numeralrule'
import { pageChaptersRule } from './pagechaptersrule'
import { placeholderRule } from './placeholderrule'
import { profileTextRule } from './profiletextrule'
import { projectPeriodRule } from './projectperiodrule'
import { projectTitleRule } from './projecttitlerule'
import { redirectRule } from './redirectrule'
import { referenceRule } from './referencerule'
import { reservedTermRule } from './reservedrule'
import type { RuleContext } from './rulecontext'
import { sceneFacesRule, sceneMotionRule } from './scenerule'
import { seoRule } from './seorule'
import { slugRule } from './slugrule'
import { collectionValidator, type Snapshot } from './snapshot'
import { translationCoverageRule } from './translationrule'

/**
 * The rules engine. Publish runs every rule on the server against the full
 * snapshot (all locales); a `block` finding stops the publish, `warn`
 * findings are returned and stored with the release. The editor queries run
 * the same code on the draft, so the CMS shows what publish will say. The
 * owner's choices in Regole (`model/rules/`) turn configurable checks off
 * or change their severity.
 */
export const findingValidator = v.object({
  rule: v.string(),
  /** The address a redirect finding is about, as it was written. */
  address: v.optional(v.string()),
  /** The metric a finding about a figure is about. */
  metricKey: v.optional(v.string()),
  severity: severityValidator,
  /** Field path inside the document, e.g. `subtitle` or `skills.frontend`. */
  field: v.string(),
  /** Null for shared (non-localized) fields. */
  locale: v.union(localeValidator, v.null()),
  message: v.string(),
})
export type Finding = Omit<Infer<typeof findingValidator>, 'rule'> & {
  rule: RuleName
}

/** A finding tagged with the document it is about, as publish reports it. */
export const documentFindingValidator = findingValidator.extend({
  collection: collectionValidator,
  key: v.string(),
})
export type DocumentFinding = Infer<typeof documentFindingValidator>

export type Rule = (snapshot: Snapshot, context: RuleContext) => Finding[]

/** Every rule; Regole lists the checks they make (`model/rules/catalog.ts`). */
export const PUBLISH_RULES: readonly Rule[] = [
  numeralRule,
  referenceRule,
  placeholderRule,
  reservedTermRule,
  projectAiSectionRule,
  projectTitleRule,
  projectPeriodRule,
  mediaRule,
  translationCoverageRule,
  imageWeightRule,
  unreviewedAiRule,
  noteRule,
  sceneFacesRule,
  sceneMotionRule,
  hrefRule,
  profileTextRule,
  chapterTitleRule,
  pageChaptersRule,
  milestoneNameRule,
  milestoneFaceRule,
  appearanceRule,
  redirectRule,
  seoRule,
  slugRule,
]

export function runPublishRules(
  snapshots: Snapshot[],
  rules: readonly Rule[],
  context: RuleContext,
): DocumentFinding[] {
  return snapshots.flatMap((snapshot) =>
    keepOnePerField(
      applyRuleSettings(
        rules.flatMap((rule) => rule(snapshot, context)),
        context.ruleSettings,
      ),
    ).map((finding) => ({
      ...finding,
      field: toSafeText(finding.field, 'unnamed field', context),
      message: toSafeText(
        finding.message,
        'This field has a problem; see the rule',
        context,
      ),
      collection: snapshot.collection,
      key: snapshot.key,
    })),
  )
}

/**
 * One finding per rule and place (P-D7): three figures in one title are one
 * thing to fix there, and the CMS says each finding in the rule's words,
 * with no figure. Every list and every count reads these findings, so they
 * all say the same. The first finding's message is kept.
 */
function keepOnePerField(findings: Finding[]): Finding[] {
  const places = new Set<string>()
  return findings.filter(({ rule, severity, field, locale, address }) => {
    const place = JSON.stringify([rule, severity, field, locale, address])
    if (places.has(place)) {
      return false
    }
    places.add(place)
    return true
  })
}

/**
 * A message or field path that echoes written text (a placeholder, a metric
 * key, a chapter key) may echo a reserved term with it; such text is
 * replaced, so no finding shown or stored ever holds one (ADR 0009).
 */
function toSafeText(
  text: string,
  replacement: string,
  { reservedTerms }: RuleContext,
) {
  return reservedTerms.hasTermIn(text) ? replacement : text
}

export function hasBlockingFinding(findings: DocumentFinding[]) {
  return findings.some((finding) => finding.severity === 'block')
}
