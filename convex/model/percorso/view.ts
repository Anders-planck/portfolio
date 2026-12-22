import { type Infer, v } from 'convex/values'

import { localeValidator } from '../content/locales'
import { faceNumberValidator, monthOfYearValidator } from '../content/milestone'
import { renderedTextValidator } from '../home/view'

/**
 * What Percorso shows, ready to render: the opening (heading, lead, stats),
 * every step and the skills and languages that close the page. Steps are sent
 * oldest first; the page shows them in face order, as the mockup does. Prose
 * arrives as rendered text, so a metric reference is already its figure
 * (ADR 0004).
 */

const percorsoMilestoneValidator = v.object({
  key: v.string(),
  startedOn: monthOfYearValidator,
  endedOn: v.union(monthOfYearValidator, v.null()),
  /** The Block face that stands for the step. */
  faceNumber: faceNumberValidator,
  title: renderedTextValidator,
  faceLabel: renderedTextValidator,
  indexLabel: renderedTextValidator,
  percorsoTitle: renderedTextValidator,
  note: renderedTextValidator,
  bullets: v.array(renderedTextValidator),
  tags: v.array(renderedTextValidator),
})
export type PercorsoMilestone = Infer<typeof percorsoMilestoneValidator>

/** Percorso, or `missing` while the Profile or every step is unpublished. */
export const percorsoViewValidator = v.union(
  v.object({ status: v.literal('missing') }),
  v.object({
    status: v.literal('ready'),
    /** The locale the opening copy comes from (for the fallback notice). */
    shownLocale: localeValidator,
    title: renderedTextValidator,
    lead: renderedTextValidator,
    openingIndexLabel: renderedTextValidator,
    closingIndexLabel: renderedTextValidator,
    stats: v.array(
      v.object({ label: renderedTextValidator, value: renderedTextValidator }),
    ),
    milestones: v.array(percorsoMilestoneValidator),
    skills: v.object({
      frontend: renderedTextValidator,
      backend: renderedTextValidator,
      infra: renderedTextValidator,
    }),
    languages: renderedTextValidator,
  }),
)
export type PercorsoView = Infer<typeof percorsoViewValidator>
