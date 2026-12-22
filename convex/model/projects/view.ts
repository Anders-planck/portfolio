import { type Infer, v } from 'convex/values'

import { localeValidator } from '../content/locales'
import { monthOfYearValidator } from '../content/milestone'
import {
  projectColorTokenValidator,
  projectKindValidator,
  projectStageValidator,
  projectTintValidator,
} from '../content/project'
import { renderedTextValidator } from '../home/view'

/**
 * What the site shows of projects, ready to render: prose arrives as
 * rendered text, so a metric reference is already its verified figure
 * (ADR 0004). A reserved project carries the method only: no product part
 * of the AI section and no links (GLOSSARY, Visibility).
 */

/** One slab: a project in the Lavori gallery. */
export const projectCardValidator = v.object({
  key: v.string(),
  title: renderedTextValidator,
  line: renderedTextValidator,
  proof: renderedTextValidator,
  kind: projectKindValidator,
  stage: projectStageValidator,
  colorToken: projectColorTokenValidator,
  /** The year the project started: the number on its slab. */
  year: v.number(),
  /** Who it was for, shown beside the kind; empty when nobody. */
  organization: v.string(),
})
export type ProjectCard = Infer<typeof projectCardValidator>

export const projectListValidator = v.array(projectCardValidator)

/** The neighbour in the project order, for "previous" and "next". */
const projectNeighbourValidator = v.object({
  key: v.string(),
  title: renderedTextValidator,
  subtitle: renderedTextValidator,
  /** The Block of "prossimo" wears the next project's colours. */
  colorToken: projectColorTokenValidator,
  /** On the next project's cover, on a phone. */
  year: v.number(),
})
export type ProjectNeighbour = Infer<typeof projectNeighbourValidator>

const linkValidator = v.union(v.string(), v.null())

/**
 * The share of work made with an agent: both figures verified, and `ratio`
 * of one to the other, for the percentage and the bar.
 */
const aiShareValidator = v.object({
  label: renderedTextValidator,
  count: v.string(),
  total: v.string(),
  ratio: v.number(),
})
export type AiShare = Infer<typeof aiShareValidator>

export const projectPageValidator = v.union(
  v.object({ status: v.literal('missing') }),
  v.object({
    status: v.literal('ready'),
    key: v.string(),
    /** The first locale other than the page's that some shown field comes
     * from, so the page can say part of it is a fallback; null when none. */
    fallbackLocale: v.union(localeValidator, v.null()),
    kind: projectKindValidator,
    stage: projectStageValidator,
    colorToken: projectColorTokenValidator,
    tagColorToken: projectTintValidator,
    lastStepColorToken: projectTintValidator,
    isReserved: v.boolean(),
    startedOn: monthOfYearValidator,
    endedOn: v.union(monthOfYearValidator, v.null()),
    organization: v.string(),
    title: renderedTextValidator,
    subtitle: renderedTextValidator,
    /** The slab's words, on the cover that stands for the Block on a phone. */
    line: renderedTextValidator,
    proof: renderedTextValidator,
    whenText: renderedTextValidator,
    sourceText: renderedTextValidator,
    stats: v.array(
      v.object({ label: renderedTextValidator, value: renderedTextValidator }),
    ),
    problemTitle: renderedTextValidator,
    problem: renderedTextValidator,
    architecture: v.array(
      v.object({
        title: renderedTextValidator,
        detail: renderedTextValidator,
        isEmphasis: v.boolean(),
      }),
    ),
    architectureNote: renderedTextValidator,
    /** Null for a reserved project: its product is not told. */
    aiProduct: v.union(renderedTextValidator, v.null()),
    aiDev: renderedTextValidator,
    /** Null while either of its two metrics has no verified reading. */
    aiShare: v.union(aiShareValidator, v.null()),
    limits: v.array(renderedTextValidator),
    learned: renderedTextValidator,
    /** Null for a reserved project, and for an address left empty. */
    links: v.object({
      repo: linkValidator,
      npm: linkValidator,
      live: linkValidator,
    }),
    /** Place in the project order among the shown projects, from 1. */
    position: v.object({ index: v.number(), total: v.number() }),
    /** Null when it is the only shown project. */
    previous: v.union(projectNeighbourValidator, v.null()),
    next: v.union(projectNeighbourValidator, v.null()),
    seo: v.object({
      title: renderedTextValidator,
      description: renderedTextValidator,
    }),
  }),
)
export type ProjectPage = Infer<typeof projectPageValidator>
export type ReadyProjectPage = Extract<ProjectPage, { status: 'ready' }>
