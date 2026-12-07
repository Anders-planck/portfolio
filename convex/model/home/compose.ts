import {
  type ChapterContentFields,
  type ChapterFields,
  toEmptyChapterContent,
} from '../content/page'
import type { ChapterMotion } from '../content/scene'
import type { SnapshotOf } from '../content/snapshot'
import { isSafeHref } from '../notes/inline'
import { type SectionInputs, toHomeFaces, toHomeSection } from './sections'
import {
  type HomeRendering,
  type HomeSources,
  pickFirstTranslation,
  renderProse,
} from './sources'
import type { HomeChapter, HomeView } from './view'

/** A chapter the scene gives no motion holds the Block still, at full size. */
const STILL_MOTION = { turnDeg: 0, scale: 1 }
const STILL_MOTION_POSE = { yawDeg: 0, scale: STILL_MOTION.scale }

/**
 * The Block pose of each chapter: the turn the earlier chapters made, so the
 * Block starts on its first face and each chapter's turn plays while the
 * reader scrolls on to the next one (pure).
 */
export function toBlockPosesFromChapterMotion(
  chapterKeys: readonly string[],
  chapterMotion: readonly ChapterMotion[],
) {
  const motions = chapterKeys.map(
    (key) =>
      chapterMotion.find((motion) => motion.chapterKey === key) ?? STILL_MOTION,
  )
  return motions.map((motion, chapterIndex) => ({
    yawDeg: motions
      .slice(0, chapterIndex)
      .reduce((turned, earlier) => turned + earlier.turnDeg, 0),
    scale: motion.scale,
  }))
}

function toHomeChapter(
  chapter: ChapterFields,
  copy: ChapterContentFields,
  context: Omit<SectionInputs, 'points'> & {
    blockPose: HomeChapter['blockPose']
  },
  rendering: HomeRendering,
): HomeChapter {
  const { blockPose, ...inputs } = context
  const render = (text: string) => renderProse(text, rendering)
  const hero =
    chapter.source === 'profile'
      ? pickFirstTranslation(inputs.profile.content, rendering.locales)
      : null
  return {
    key: chapter.key,
    eyebrow: render(copy.eyebrow),
    // The hero's heading and subtitle are the Profile's (one source for them).
    title: render(
      hero === null ? copy.title : `${hero.titleLine1} ${hero.titleLine2}`,
    ),
    body: render(hero === null ? copy.body : hero.subtitle),
    // An address the publish rules would refuse never reaches the page, even
    // from a draft in preview or a version published before the rule.
    ctas: copy.ctas
      .filter((cta) => isSafeHref(cta.href))
      .map((cta) => ({ label: render(cta.label), href: cta.href })),
    scrollShare: chapter.scrollShare,
    blockPose,
    section: toHomeSection(
      chapter.source,
      { ...inputs, points: copy.points.map(render) },
      rendering,
    ),
  }
}

/**
 * A chapter's copy in the first asked locale that has it (pure): a locale
 * with copy for only some chapters still shows those, and the others fall
 * back chapter by chapter. A chapter no locale has copy for starts empty.
 */
function pickChapterCopy(
  page: SnapshotOf<'page'>,
  chapterKey: string,
  { locales }: HomeRendering,
): ChapterContentFields {
  for (const locale of locales) {
    const copy = page.content
      .find((record) => record.locale === locale)
      ?.chapters.find((entry) => entry.chapterKey === chapterKey)
    if (copy !== undefined) {
      return copy
    }
  }
  return toEmptyChapterContent(chapterKey)
}

/**
 * Home from its documents (pure): the visible chapters in page order with
 * their copy in the first asked locale the page has, the Block faces and
 * settings of the scene, and what each chapter's source brings. Missing
 * while the page, the scene or the Profile is not there.
 */
export function composeHomeView(
  sources: HomeSources,
  rendering: HomeRendering,
): HomeView {
  const { page, scene, profile } = sources
  const pageCopy =
    page === null ? null : pickFirstTranslation(page.content, rendering.locales)
  // The hero and the contacts are the Profile's: without it Home would show
  // made-up defaults ("not available", no email), so it is missing too.
  if (
    page === null ||
    scene === null ||
    profile === null ||
    pageCopy === null
  ) {
    return { status: 'missing' }
  }
  const faces = toHomeFaces(scene, sources, rendering)
  // Poses follow every chapter, hidden ones too: hiding a chapter never
  // turns the Block to another face for the chapters after it.
  const blockPoses = toBlockPosesFromChapterMotion(
    page.fields.chapters.map((chapter) => chapter.key),
    scene.fields.chapterMotion,
  )
  const { size, perspective, tiltDeg, drag, pointerFollow } = scene.fields
  return {
    status: 'ready',
    shownLocale: pageCopy.locale,
    chapters: page.fields.chapters.flatMap((chapter, chapterIndex) =>
      chapter.isVisible
        ? [
            toHomeChapter(
              chapter,
              pickChapterCopy(page, chapter.key, rendering),
              {
                sources,
                profile,
                faces,
                blockPose: blockPoses[chapterIndex] ?? STILL_MOTION_POSE,
              },
              rendering,
            ),
          ]
        : [],
    ),
    faces,
    block: { size, perspective, tiltDeg, drag, pointerFollow },
  }
}
