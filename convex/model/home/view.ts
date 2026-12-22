import { type Infer, v } from 'convex/values'

import { localeValidator } from '../content/locales'
import { monthOfYearValidator } from '../content/milestone'
import {
  projectColorTokenValidator,
  projectKindValidator,
} from '../content/project'
import {
  blockArrangementValidator,
  sceneFieldsValidator,
  stageOffsetValidator,
  turnEasingValidator,
} from '../content/scene'

/**
 * What Home shows, ready to render: every chapter with its copy, the Block
 * and the content each chapter's source brings. Prose arrives as rendered
 * text, so a metric reference is already its figure (ADR 0004).
 */

/** Prose with its metric references rendered (`model/metrics/render.ts`). */
export const renderedTextValidator = v.array(
  v.union(
    v.object({ kind: v.literal('text'), text: v.string() }),
    v.object({
      kind: v.literal('metric'),
      key: v.string(),
      text: v.string(),
      verifiedAt: v.number(),
    }),
    v.object({ kind: v.literal('unavailable'), key: v.string() }),
  ),
)
export type RenderedText = Infer<typeof renderedTextValidator>

const renderedLinkValidator = v.object({
  label: renderedTextValidator,
  href: v.string(),
})

/** One Block face: its label, its year and its project's colour. */
const homeFaceValidator = v.object({
  key: v.string(),
  label: renderedTextValidator,
  year: v.number(),
  colorToken: projectColorTokenValidator,
  /** The face's published project; null when it has none. */
  projectKey: v.union(v.string(), v.null()),
  /** The title of the face's project; null when it has none published. */
  projectTitle: v.union(renderedTextValidator, v.null()),
})
export type HomeFace = Infer<typeof homeFaceValidator>

const homeSlabValidator = v.object({
  key: v.string(),
  /** The year the project started: the number on its slab. */
  year: v.number(),
  title: renderedTextValidator,
  line: renderedTextValidator,
  kind: projectKindValidator,
  colorToken: projectColorTokenValidator,
})
export type HomeSlab = Infer<typeof homeSlabValidator>

const homeMilestoneValidator = v.object({
  key: v.string(),
  startedOn: monthOfYearValidator,
  endedOn: v.union(monthOfYearValidator, v.null()),
  title: renderedTextValidator,
})
export type HomeMilestone = Infer<typeof homeMilestoneValidator>

/** What a chapter shows under its copy, by its source (`page.ts`). */
export const homeSectionValidator = v.union(
  v.object({
    kind: v.literal('profile'),
    statusLabel: renderedTextValidator,
    isAvailable: v.boolean(),
    availabilityLabel: renderedTextValidator,
  }),
  v.object({ kind: v.literal('faces'), faces: v.array(homeFaceValidator) }),
  v.object({ kind: v.literal('projects'), slabs: v.array(homeSlabValidator) }),
  v.object({ kind: v.literal('page'), points: v.array(renderedTextValidator) }),
  v.object({
    kind: v.literal('milestones'),
    milestones: v.array(homeMilestoneValidator),
  }),
  v.object({
    kind: v.literal('contacts'),
    email: v.string(),
    contactLabel: renderedTextValidator,
    links: v.array(renderedLinkValidator),
  }),
)
export type HomeSection = Infer<typeof homeSectionValidator>

export const homeChapterValidator = v.object({
  key: v.string(),
  eyebrow: renderedTextValidator,
  indexLabel: renderedTextValidator,
  title: renderedTextValidator,
  body: renderedTextValidator,
  ctas: v.array(renderedLinkValidator),
  scrollShare: v.number(),
  /** The Block's pose while this chapter is read (the scene's motion). */
  blockPose: v.object({
    /** Where the Block's turn starts in this chapter. */
    yawDeg: v.number(),
    /** How far it turns while the chapter scrolls. */
    turnDeg: v.number(),
    scale: v.number(),
    stageOffset: stageOffsetValidator,
    arrangement: blockArrangementValidator,
    turnEasing: turnEasingValidator,
  }),
  section: homeSectionValidator,
})
export type HomeChapter = Infer<typeof homeChapterValidator>

/** The Block settings Home renders with (cms-scena). */
export const homeBlockValidator = sceneFieldsValidator.pick(
  'size',
  'perspective',
  'tiltDeg',
  'drag',
  'pointerFollow',
)
export type HomeBlock = Infer<typeof homeBlockValidator>

/**
 * Home, or `missing` while its page or scene is not published. `shownLocale`
 * is the locale the page copy comes from: the first of the asked locales
 * that has it, so the page can say it shows a fallback translation.
 */
export const homeViewValidator = v.union(
  v.object({ status: v.literal('missing') }),
  v.object({
    status: v.literal('ready'),
    shownLocale: localeValidator,
    chapters: v.array(homeChapterValidator),
    faces: v.array(homeFaceValidator),
    block: homeBlockValidator,
  }),
)
export type HomeView = Infer<typeof homeViewValidator>
