import type { Locale } from '../content/locales'
import type { RuleContext } from '../content/rulecontext'
import type { Snapshot } from '../content/snapshot'
import type { RuleName } from '../rules/names'
import { type MarkdownProblem, parseNoteMarkdown } from './markdown'
import { MAX_NOTES } from './tables'

/**
 * The publish rule of the `note` collection (pure). It blocks a note the
 * site could not show: a bad or taken slug, no Italian title (the source
 * language every locale falls back to) or an empty one, an empty Italian
 * summary, a body whose directives do not parse, a metric directive naming
 * no metric or one with no value. Figures are checked by the media rule
 * (`content/mediarule.ts`).
 * Same finding shape as `rules.ts`, without importing it (see `numeralrule.ts`).
 */

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

type NoteSnapshot = Extract<Snapshot, { collection: 'note' }>

interface NoteFinding {
  rule: RuleName
  severity: 'block' | 'warn'
  field: string
  locale: Locale | null
  message: string
  metricKey?: string
}

export function noteRule(
  snapshot: Snapshot,
  context: RuleContext,
): NoteFinding[] {
  if (snapshot.collection !== 'note') {
    return []
  }
  return [
    ...(context.noteCount > MAX_NOTES
      ? [toBlockingFinding('note-limit', 'slug', null, 'Too many notes')]
      : []),
    ...findSlugFindings(snapshot, context),
    ...findTitleFindings(snapshot),
    ...findSummaryFindings(snapshot),
    ...findLinkedProjectFindings(snapshot, context),
    ...snapshot.content.flatMap(({ locale, body }) =>
      findBodyFindings({ locale, body }, context),
    ),
  ]
}

function toBlockingFinding(
  rule: RuleName,
  field: string,
  locale: Locale | null,
  message: string,
): NoteFinding {
  return { rule, severity: 'block', field, locale, message }
}

function findSlugFindings(
  { key, fields }: NoteSnapshot,
  context: RuleContext,
): NoteFinding[] {
  const { slug } = fields
  if (!SLUG_PATTERN.test(slug)) {
    return [
      toBlockingFinding(
        'note-slug',
        'slug',
        null,
        'The slug must be lowercase words joined by hyphens',
      ),
    ]
  }
  const isTaken = context.noteSlugClaims.some(
    (claim) => claim.key !== key && claim.slug === slug,
  )
  return isTaken
    ? [
        toBlockingFinding(
          'note-slug-taken',
          'slug',
          null,
          'Another note uses this slug',
        ),
      ]
    : []
}

function findLinkedProjectFindings(
  { fields }: NoteSnapshot,
  context: RuleContext,
): NoteFinding[] {
  return fields.linkedProjectKeys.some(
    (key) => !context.shownProjectKeys.has(key),
  )
    ? [
        toBlockingFinding(
          'note-linked-project',
          'linkedProjectKeys',
          null,
          'A linked project is not live and shown',
        ),
      ]
    : []
}

function findTitleFindings({ content }: NoteSnapshot): NoteFinding[] {
  const hasItalian = content.some((record) => record.locale === 'it')
  return [
    ...(hasItalian
      ? []
      : [toBlockingFinding('note-title', 'title', 'it', 'No Italian title')]),
    ...content
      // A translation without a title shows the Italian one, with the
      // translation rule's warning: written in part, it never blocks.
      .filter((record) => record.locale === 'it' && record.title.trim() === '')
      .map((record) =>
        toBlockingFinding('note-title', 'title', record.locale, 'Empty title'),
      ),
  ]
}

/** Every locale falls back to the Italian summary, as to the Italian title. */
function findSummaryFindings({ content }: NoteSnapshot): NoteFinding[] {
  return content
    .filter((record) => record.locale === 'it' && record.summary.trim() === '')
    .map((record) =>
      toBlockingFinding(
        'note-summary',
        'summary',
        record.locale,
        'Empty summary',
      ),
    )
}

function findBodyFindings(
  { locale, body }: { locale: Locale; body: string },
  context: RuleContext,
): NoteFinding[] {
  const { blocks, problems } = parseNoteMarkdown(body)
  return [
    ...problems.map((problem) =>
      toBlockingFinding(
        `note-${problem.kind}`,
        'body',
        locale,
        toProblemMessage(problem),
      ),
    ),
    ...blocks.flatMap((parsed) =>
      parsed.kind === 'metric'
        ? toMetricFindings(parsed.key, locale, context)
        : [],
    ),
  ]
}

/** A metric directive names a metric that exists and has a value. */
function toMetricFindings(
  key: string,
  locale: Locale,
  context: RuleContext,
): NoteFinding[] {
  if (!context.metricKeys.has(key)) {
    return [
      toBlockingFinding(
        'unknown-metric',
        'body',
        locale,
        'No metric has this key',
      ),
    ]
  }
  if (context.metricKeysWithoutValue.has(key)) {
    return [
      {
        ...toBlockingFinding(
          'metric-without-value',
          'body',
          locale,
          'The metric has no value yet',
        ),
        metricKey: key,
      },
    ]
  }
  return []
}

function toProblemMessage(problem: MarkdownProblem) {
  const where = `line ${String(problem.line)}`
  return problem.kind === 'missing-attribute'
    ? `A directive needs a valid "${problem.attribute}" (${where})`
    : `Directive problem: ${problem.kind} (${where})`
}
