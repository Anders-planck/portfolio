import {
  type ChapterContentFields,
  type ChapterFields,
  toEmptyChapterContent,
} from '../content/page'
import type { ChapterMotion } from '../content/scene'
import type { SnapshotOf } from '../content/snapshot'
import { toHomeFaces, toHomeSection } from './sections'
import {
  type HomeRendering,
  type HomeSources,
  pickFirstTranslation,
  renderProse,
} from './sources'
import type { HomeChapter, HomeFace, HomeView } from './view'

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
  context: {
    sources: HomeSources
    faces: HomeFace[]
    blockPose: HomeChapter['blockPose']
  },
  rendering: HomeRendering,
): HomeChapter {
  const { sources, faces, blockPose } = context
  const render = (text: string) => renderProse(text, rendering)
  const hero =
    chapter.source === 'profile' && sources.profile !== null
      ? pickFirstTranslation(sources.profile.content, rendering.locales)
      : null
  return {
    key: chapter.key,
    eyebrow: render(copy.eyebrow),
    // The hero's heading and subtitle are the Profile's (one source for them).
    title: render(
      hero === null ? copy.title : `${hero.titleLine1} ${hero.titleLine2}`,
    ),
    body: render(hero === null ? copy.body : hero.subtitle),
    ctas: copy.ctas.map((cta) => ({
      label: render(cta.label),
      href: cta.href,
    })),
    scrollShare: chapter.scrollShare,
    blockPose,
    section: toHomeSection(
      chapter.source,
      { sources, faces, points: copy.points.map(render) },
      rendering,
    ),
  }
}

function toVisibleChapters(page: SnapshotOf<'page'>) {
  return page.fields.chapters.filter((chapter) => chapter.isVisible)
}

/**
 * Home from its documents (pure): the visible chapters in page order with
 * their copy in the first asked locale the page has, the Block faces and
 * settings of the scene, and what each chapter's source brings. Missing
 * while the page or the scene is not there.
 */
export function composeHomeView(
  sources: HomeSources,
  rendering: HomeRendering,
): HomeView {
  const { page, scene } = sources
  const pageCopy =
    page === null ? null : pickFirstTranslation(page.content, rendering.locales)
  if (page === null || scene === null || pageCopy === null) {
    return { status: 'missing' }
  }
  const faces = toHomeFaces(scene, sources, rendering)
  const chapters = toVisibleChapters(page)
  const blockPoses = toBlockPosesFromChapterMotion(
    chapters.map((chapter) => chapter.key),
    scene.fields.chapterMotion,
  )
  const { size, perspective, tiltDeg, drag, pointerFollow } = scene.fields
  return {
    status: 'ready',
    shownLocale: pageCopy.locale,
    chapters: chapters.map((chapter, chapterIndex) =>
      toHomeChapter(
        chapter,
        pageCopy.chapters.find((copy) => copy.chapterKey === chapter.key) ??
          toEmptyChapterContent(chapter.key),
        {
          sources,
          faces,
          blockPose: blockPoses[chapterIndex] ?? STILL_MOTION_POSE,
        },
        rendering,
      ),
    ),
    faces,
    block: { size, perspective, tiltDeg, drag, pointerFollow },
  }
}
