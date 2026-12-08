import { type Infer, v } from 'convex/values'

import { findPlaceholders } from '../content/placeholderrule'
import { findFreeNumerals } from '../metrics/numerals'
import {
  findMalformedReferences,
  listReferencedMetricKeys,
} from '../metrics/references'
import { AI_MODE_SPECS, type AiMode } from './modes'

/**
 * The check every proposal passes before it is stored or shown (ADR 0006,
 * resolution 21), pure. It applies the publish rules to the one text: no
 * free number (ADR 0004), no placeholder, no malformed or unknown metric
 * reference, no reserved term (ADR 0009); and the assistant "never adds or
 * changes numbers": every metric reference and every year in the proposal
 * was in the text it worked from. Alt text holds no digit at all.
 */

export const proposalRefusalReasonValidator = v.union(
  v.literal('empty'),
  v.literal('too-long'),
  v.literal('free-numeral'),
  v.literal('placeholder'),
  v.literal('malformed-reference'),
  v.literal('unknown-metric'),
  v.literal('invented-number'),
  v.literal('reserved-term'),
)
export type ProposalRefusalReason = Infer<typeof proposalRefusalReasonValidator>

export type ProposalCheckOutcome =
  | { kind: 'passed'; text: string }
  | { kind: 'refused'; reason: ProposalRefusalReason }

export interface ProposalCheckInput {
  /** What the assistant wrote. */
  text: string
  /** The text it worked from; empty when it worked from an image. */
  source: string
  mode: AiMode
  knownMetricKeys: ReadonlySet<string>
  hasReservedTerm: (text: string) => boolean
  /**
   * The text is still being written: what ends in an unfinished figure,
   * reference or placeholder is not judged yet, and empty is fine.
   */
  isPartial?: boolean
}

const YEAR_PATTERN = /\b(?:199\d|20\d\d)\b/g

function listYears(text: string): string[] {
  return Array.from(text.matchAll(YEAR_PATTERN), ([year]) => year)
}

function isSubset(items: readonly string[], among: readonly string[]) {
  return items.every((item) => among.includes(item))
}

function hasNumberProblem({ text, mode }: ProposalCheckInput) {
  if (mode === 'alt-text') {
    return /\p{N}/u.test(text)
  }
  return findFreeNumerals(text).length > 0
}

function refuseWhenMalformed(input: ProposalCheckInput) {
  const { text, knownMetricKeys } = input
  if (findMalformedReferences(text).length > 0) {
    return 'malformed-reference' as const
  }
  const unknown = listReferencedMetricKeys(text).some(
    (key) => !knownMetricKeys.has(key),
  )
  return unknown ? ('unknown-metric' as const) : null
}

/** A text without its unfinished tail: a figure, `{{m:…` or `[…` still being typed. */
function toSettledText(text: string) {
  return text
    .replace(/\{\{[^}]*$/, '')
    .replace(/\[[^\]]*$/, '')
    .replace(/[\p{N}.,]+$/u, '')
}

/** The first rule a settled, non-empty text breaks, or null. */
function findBrokenRule(
  input: ProposalCheckInput,
): ProposalRefusalReason | null {
  const { text, mode } = input
  const { maxLength } = AI_MODE_SPECS[mode]
  if (maxLength !== null && text.length > maxLength) {
    return 'too-long'
  }
  if (input.hasReservedTerm(text)) {
    return 'reserved-term'
  }
  if (hasNumberProblem(input)) {
    return 'free-numeral'
  }
  if (findPlaceholders(text).length > 0) {
    return 'placeholder'
  }
  const malformed = refuseWhenMalformed(input)
  if (malformed !== null) {
    return malformed
  }
  const keptReferences = isSubset(
    listReferencedMetricKeys(text),
    listReferencedMetricKeys(input.source),
  )
  const keptYears = isSubset(listYears(text), listYears(input.source))
  return keptReferences && keptYears ? null : 'invented-number'
}

export function checkProposal(input: ProposalCheckInput): ProposalCheckOutcome {
  const text = (
    input.isPartial === true ? toSettledText(input.text) : input.text
  ).trim()
  if (text === '') {
    return input.isPartial === true
      ? { kind: 'passed', text }
      : { kind: 'refused', reason: 'empty' }
  }
  const broken = findBrokenRule({ ...input, text })
  return broken === null
    ? { kind: 'passed', text }
    : { kind: 'refused', reason: broken }
}
