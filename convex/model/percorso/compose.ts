import type { Locale } from '../content/locales'
import { isList, isText, LocalesRead } from '../content/localesread'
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

function pickMilestoneCopy(
  records: readonly (MilestoneContentFields & { locale: Locale })[],
  read: LocalesRead,
): MilestoneContentFields {
  return {
    title: read.pick(records, (record) => record.title, isText, ''),
    faceLabel: read.pick(records, (record) => record.faceLabel, isText, ''),
    indexLabel: read.pick(records, (record) => record.indexLabel, isText, ''),
    percorsoTitle: read.pick(
      records,
      (record) => record.percorsoTitle,
      isText,
      '',
    ),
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
    indexLabel: render(copy.indexLabel),
    percorsoTitle: render(copy.percorsoTitle),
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
    openingIndexLabel: render(
      read.pick(
        records,
        (record) => record.percorsoOpeningIndexLabel,
        isText,
        '',
      ),
    ),
    closingIndexLabel: render(
      read.pick(
        records,
        (record) => record.percorsoClosingIndexLabel,
        isText,
        '',
      ),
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
