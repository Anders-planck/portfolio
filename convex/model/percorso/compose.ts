import type { Locale } from '../content/locales'
import {
  type MilestoneContentFields,
  pickMilestoneContentFields,
  toMilestoneFields,
} from '../content/milestone'
import { sortMilestonesChronologically } from '../content/milestoneorder'
import { pickProfileContentFields } from '../content/profile'
import type { SnapshotOf } from '../content/snapshot'
import { type HomeRendering, renderProse } from '../home/sources'
import type { PercorsoMilestone, PercorsoView } from './view'

/** The documents Percorso is made of (published, same as Home's). */
export interface PercorsoSources {
  profile: SnapshotOf<'profile'> | null
  milestones: readonly SnapshotOf<'milestone'>[]
}

/** Where the copy shown came from: the asked locales read, as they are used. */
class LocalesRead {
  private readonly used = new Set<Locale>()
  private readonly asked: readonly Locale[]

  constructor(asked: readonly Locale[]) {
    this.asked = asked
  }

  /**
   * The first asked locale whose record has the field written (a field
   * saved empty counts as not written, so editing one field of a locale
   * never blanks the others). Records the locale of what it returns.
   */
  pick<LocaleRecord extends { locale: Locale }, FieldValue>(
    records: readonly LocaleRecord[],
    read: (record: LocaleRecord) => FieldValue,
    isWritten: (value: FieldValue) => boolean,
    empty: FieldValue,
  ): FieldValue {
    for (const locale of this.asked) {
      const record = records.find((entry) => entry.locale === locale)
      if (record !== undefined && isWritten(read(record))) {
        this.used.add(locale)
        return read(record)
      }
    }
    return empty
  }

  /** The least preferred asked locale that gave something: the one to name. */
  get shown(): Locale | null {
    return (
      [...this.asked].reverse().find((locale) => this.used.has(locale)) ?? null
    )
  }
}

const isText = (text: string) => text.trim() !== ''
const isList = (list: readonly unknown[]) => list.length > 0

function pickMilestoneCopy(
  records: readonly (MilestoneContentFields & { locale: Locale })[],
  read: LocalesRead,
): MilestoneContentFields {
  return {
    title: read.pick(records, (record) => record.title, isText, ''),
    faceLabel: read.pick(records, (record) => record.faceLabel, isText, ''),
    note: read.pick(records, (record) => record.note, isText, ''),
    bullets: read.pick(records, (record) => record.bullets, isList, []),
    tags: read.pick(records, (record) => record.tags, isList, []),
  }
}

function toPercorsoMilestone(
  milestone: SnapshotOf<'milestone'>,
  copy: MilestoneContentFields,
  rendering: HomeRendering,
): PercorsoMilestone {
  const render = (text: string) => renderProse(text, rendering)
  const { startedOn, endedOn, faceNumber } = toMilestoneFields(milestone.fields)
  return {
    key: milestone.key,
    startedOn,
    endedOn,
    faceNumber,
    title: render(copy.title),
    faceLabel: render(copy.faceLabel),
    note: render(copy.note),
    bullets: copy.bullets.map(render),
    tags: copy.tags.map(render),
  }
}

/**
 * Percorso from its documents (pure): the Profile's heading, lead, stats,
 * skills and languages, and every step oldest first. Each field comes from
 * the first asked locale that wrote it, one field at a time, so a locale
 * with only some fields written shows those and the rest come from the next
 * (ticket 08's rule, `pickChapterCopy`). `shownLocale` is the least
 * preferred locale anything came from, so the fallback notice shows
 * whenever any of it fell back. A step with no title in any asked locale is
 * left out. Missing while the Profile has no heading or no step is left, so
 * the page never shows made-up defaults.
 */
export function composePercorsoView(
  { profile, milestones }: PercorsoSources,
  rendering: HomeRendering,
): PercorsoView {
  if (profile === null) {
    return { status: 'missing' }
  }
  const read = new LocalesRead(rendering.locales)
  const records = profile.content.map((record) => ({
    ...pickProfileContentFields(record),
    locale: record.locale,
  }))
  const title = read.pick(records, (record) => record.percorsoTitle, isText, '')
  const steps = sortMilestonesChronologically(milestones).flatMap(
    (milestone) => {
      const copy = pickMilestoneCopy(
        milestone.content.map((record) => ({
          ...pickMilestoneContentFields(record),
          locale: record.locale,
        })),
        read,
      )
      return isText(copy.title) ? [{ milestone, copy }] : []
    },
  )
  const shownLocale = read.shown
  if (title === '' || steps.length === 0 || shownLocale === null) {
    return { status: 'missing' }
  }
  const render = (text: string) => renderProse(text, rendering)
  const { frontend, backend, infra } = profile.fields.skills
  return {
    status: 'ready',
    shownLocale,
    title: render(title),
    lead: render(
      read.pick(records, (record) => record.percorsoLead, isText, ''),
    ),
    stats: read
      .pick(records, (record) => record.stats, isList, [])
      .map(({ label, value }) => ({
        label: render(label),
        value: render(value),
      })),
    milestones: steps.map(({ milestone, copy }) =>
      toPercorsoMilestone(milestone, copy, rendering),
    ),
    skills: {
      frontend: render(frontend),
      backend: render(backend),
      infra: render(infra),
    },
    languages: render(
      read.pick(records, (record) => record.languages, isText, ''),
    ),
  }
}
