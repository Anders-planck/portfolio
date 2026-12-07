import { sortMilestonesChronologically } from '../content/milestoneorder'
import type { SnapshotOf } from '../content/snapshot'
import {
  type HomeRendering,
  pickFirstTranslation,
  renderProse,
} from '../home/sources'
import type { PercorsoMilestone, PercorsoView } from './view'

/** The documents Percorso is made of (published, same as Home's). */
export interface PercorsoSources {
  profile: SnapshotOf<'profile'> | null
  milestones: readonly SnapshotOf<'milestone'>[]
}

function toPercorsoMilestone(
  milestone: SnapshotOf<'milestone'>,
  rendering: HomeRendering,
): PercorsoMilestone {
  const copy = pickFirstTranslation(milestone.content, rendering.locales)
  const render = (text: string) => renderProse(text, rendering)
  const { startedOn, endedOn, faceNumber } = milestone.fields
  return {
    key: milestone.key,
    startedOn,
    endedOn,
    faceNumber,
    title: render(copy?.title ?? ''),
    faceLabel: render(copy?.faceLabel ?? ''),
    note: render(copy?.note ?? ''),
    bullets: (copy?.bullets ?? []).map(render),
    tags: (copy?.tags ?? []).map(render),
  }
}

/**
 * Percorso from its documents (pure): the Profile's heading, lead, stats,
 * skills and languages, and every step oldest first, each in the first asked
 * locale it has copy in. Missing while the Profile (with copy in an asked
 * locale) or all steps are unpublished, so the page never shows made-up
 * defaults.
 */
export function composePercorsoView(
  { profile, milestones }: PercorsoSources,
  rendering: HomeRendering,
): PercorsoView {
  const copy =
    profile === null
      ? null
      : pickFirstTranslation(profile.content, rendering.locales)
  if (profile === null || copy === null || milestones.length === 0) {
    return { status: 'missing' }
  }
  const render = (text: string) => renderProse(text, rendering)
  const { frontend, backend, infra } = profile.fields.skills
  return {
    status: 'ready',
    shownLocale: copy.locale,
    title: render(copy.percorsoTitle),
    lead: render(copy.percorsoLead),
    stats: copy.stats.map(({ label, value }) => ({
      label: render(label),
      value: render(value),
    })),
    milestones: sortMilestonesChronologically(milestones).map((milestone) =>
      toPercorsoMilestone(milestone, rendering),
    ),
    skills: {
      frontend: render(frontend),
      backend: render(backend),
      infra: render(infra),
    },
    languages: render(copy.languages),
  }
}
