import { isList, isText, LocalesRead } from '../content/localesread'
import {
  type ChapterContentFields,
  type ChapterFields,
  toEmptyChapterContent,
} from '../content/page'
import type { ChapterMotion } from '../content/scene'
import type { SnapshotOf } from '../content/snapshot'
import { isSafeHref } from '../notes/inline'
import {
  type SectionInputs,
  toHomeFaces,
  toHomeSection,
  toProfileRecords,
} from './sections'
import { type HomeRendering, type HomeSources, renderProse } from './sources'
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

/** The hero's heading and subtitle, each field from the first locale that wrote it. */
function pickHeroCopy({
  profile,
  read,
}: Pick<SectionInputs, 'profile' | 'read'>) {
  const records = toProfileRecords(profile)
  const firstLine = read.pick(
    records,
    (record) => record.titleLine1,
    isText,
    '',
  )
  const secondLine = read.pick(
    records,
    (record) => record.titleLine2,
    isText,
    '',
  )
  return {
    title: [firstLine, secondLine].filter(isText).join(' '),
    subtitle: read.pick(records, (record) => record.subtitle, isText, ''),
  }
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
  // The hero's heading and subtitle are the Profile's (one source for them).
  const hero = chapter.source === 'profile' ? pickHeroCopy(inputs) : null
  return {
    key: chapter.key,
    eyebrow: render(copy.eyebrow),
    title: render(hero === null ? copy.title : hero.title),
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
 * A chapter's copy, one field at a time: eyebrow, title, body, points and
 * the call-to-action list each come from the first asked locale that wrote
 * them, so a chapter written in part shows what it has and the rest falls
 * back. A chapter no asked locale wrote starts empty.
 */
function pickChapterCopy(
  page: SnapshotOf<'page'>,
  chapterKey: string,
  read: LocalesRead,
): ChapterContentFields {
  const records = page.content.flatMap(({ locale, chapters }) => {
    const copy = chapters.find((entry) => entry.chapterKey === chapterKey)
    return copy === undefined ? [] : [{ ...copy, locale }]
  })
  const empty = toEmptyChapterContent(chapterKey)
  return {
    chapterKey,
    eyebrow: read.pick(
      records,
      (record) => record.eyebrow,
      isText,
      empty.eyebrow,
    ),
    title: read.pick(records, (record) => record.title, isText, empty.title),
    body: read.pick(records, (record) => record.body, isText, empty.body),
    points: read.pick(records, (record) => record.points, isList, empty.points),
    ctas: read.pick(records, (record) => record.ctas, isList, empty.ctas),
  }
}

/**
 * Home from its documents (pure): the visible chapters in page order with
 * their copy, each field from the first asked locale that wrote it (never
 * one whole record), the Block faces and settings of the scene, and what
 * each chapter's source brings. Missing while the page, the scene or the
 * Profile is not there, or the page has no copy in any asked locale.
 */
export function composeHomeView(
  sources: HomeSources,
  rendering: HomeRendering,
): HomeView {
  const { page, scene, profile } = sources
  // The hero and the contacts are the Profile's: without it Home would show
  // made-up defaults ("not available", no email), so it is missing too.
  if (
    page === null ||
    scene === null ||
    profile === null ||
    !page.content.some(({ locale }) => rendering.locales.includes(locale))
  ) {
    return { status: 'missing' }
  }
  const read = new LocalesRead(rendering.locales)
  const faces = toHomeFaces(scene, sources, rendering, read)
  // Poses follow every chapter, hidden ones too: hiding a chapter never
  // turns the Block to another face for the chapters after it.
  const blockPoses = toBlockPosesFromChapterMotion(
    page.fields.chapters.map((chapter) => chapter.key),
    scene.fields.chapterMotion,
  )
  const { size, perspective, tiltDeg, drag, pointerFollow } = scene.fields
  const chapters = page.fields.chapters.flatMap((chapter, chapterIndex) =>
    chapter.isVisible
      ? [
          toHomeChapter(
            chapter,
            pickChapterCopy(page, chapter.key, read),
            {
              sources,
              profile,
              faces,
              read,
              blockPose: blockPoses[chapterIndex] ?? STILL_MOTION_POSE,
            },
            rendering,
          ),
        ]
      : [],
  )
  return {
    status: 'ready',
    // The least preferred locale any shown text came from, so the notice
    // shows whenever part of the page fell back.
    shownLocale: read.shown ?? rendering.locales[0],
    chapters,
    faces,
    block: { size, perspective, tiltDeg, drag, pointerFollow },
  }
}
