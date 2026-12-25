import { type Infer, v } from 'convex/values'

/**
 * Page collection: an immersive page as a sequence of chapters (cms-pagine).
 * One document per page (key `home`, later the other immersive pages); the
 * chapter list (order, scroll share, visibility, source) is shared, the copy
 * of each chapter is per locale. Numbers never live here (ADR 0004).
 */

/**
 * Where a chapter takes what it shows under its copy ("Contenuto da"):
 * `profile` takes the heading, subtitle and status from the Profile (the
 * hero), `faces` the Block faces of the scene, `projects` the first
 * projects as slabs, `page` only the chapter's own copy and points,
 * `milestones` the career steps, `contacts` the Profile's email and links.
 */
export const chapterSourceValidator = v.union(
  v.literal('profile'),
  v.literal('faces'),
  v.literal('projects'),
  v.literal('page'),
  v.literal('milestones'),
  v.literal('contacts'),
)
export type ChapterSource = Infer<typeof chapterSourceValidator>

/** One chapter of a page, in page order. */
export const chapterFieldsValidator = v.object({
  /** The anchor (`#key`), unique on the page and the same in every locale. */
  key: v.string(),
  /** The pacing weight; the average chapter scrolls one viewport. */
  scrollShare: v.number(),
  isVisible: v.boolean(),
  source: chapterSourceValidator,
})
export type ChapterFields = Infer<typeof chapterFieldsValidator>

export const pageFieldsValidator = v.object({
  chapters: v.array(chapterFieldsValidator),
})
export type PageFields = Infer<typeof pageFieldsValidator>

/** A call to action under a chapter's copy: a site path or an address. */
export const ctaValidator = v.object({ label: v.string(), href: v.string() })
export type Cta = Infer<typeof ctaValidator>

/** The copy of one chapter in one locale. */
export const chapterContentFieldsValidator = v.object({
  chapterKey: v.string(),
  eyebrow: v.string(),
  /** The short name in the chapter index and navigation; the eyebrow when unwritten. */
  indexLabel: v.optional(v.string()),
  title: v.string(),
  body: v.string(),
  /** A numbered list under the copy (the AI chapter's checks). */
  points: v.array(v.string()),
  ctas: v.array(ctaValidator),
})
export type ChapterContentFields = Infer<typeof chapterContentFieldsValidator>

export const pageContentFieldsValidator = v.object({
  chapters: v.array(chapterContentFieldsValidator),
})
export type PageContentFields = Infer<typeof pageContentFieldsValidator>

export const EMPTY_PAGE_FIELDS: PageFields = { chapters: [] }
export const EMPTY_PAGE_CONTENT_FIELDS: PageContentFields = { chapters: [] }

/** The copy a chapter starts from in a locale before its first edit. */
export function toEmptyChapterContent(
  chapterKey: string,
): ChapterContentFields {
  return { chapterKey, eyebrow: '', title: '', body: '', points: [], ctas: [] }
}

/** The per-locale content of a record that carries more (a snapshot entry). */
export function pickPageContentFields(
  record: PageContentFields,
): PageContentFields {
  return { chapters: record.chapters }
}

/** Chapters one page holds at most; the mockups use six. */
export const MAX_PAGE_CHAPTERS = 12
/** A chapter's scroll share is a whole weight in this range. */
export const SCROLL_SHARE_LIMITS = { min: 1, max: 100 } as const

/** A chapter's eyebrow and index name, longer than which they are not saved (S-D7). */
export const CHAPTER_LABEL_MAX_LENGTH = 24

/** Whether every chapter's eyebrow and index name fit their limit (pure). */
export function areChapterLabelsInLimits({
  chapters,
}: PageContentFields): boolean {
  return chapters.every(
    ({ eyebrow, indexLabel = '' }) =>
      eyebrow.length <= CHAPTER_LABEL_MAX_LENGTH &&
      indexLabel.length <= CHAPTER_LABEL_MAX_LENGTH,
  )
}

const CHAPTER_KEY_PATTERN = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/

function isScrollShare(scrollShare: number) {
  return (
    Number.isInteger(scrollShare) &&
    scrollShare >= SCROLL_SHARE_LIMITS.min &&
    scrollShare <= SCROLL_SHARE_LIMITS.max
  )
}

/**
 * Whether a chapter list can be saved (pure): at most `MAX_PAGE_CHAPTERS`,
 * anchors in kebab case and unique, scroll shares whole and in range.
 */
export function arePageFieldsValid({ chapters }: PageFields): boolean {
  const keys = chapters.map((chapter) => chapter.key)
  return (
    chapters.length <= MAX_PAGE_CHAPTERS &&
    new Set(keys).size === keys.length &&
    keys.every((key) => CHAPTER_KEY_PATTERN.test(key)) &&
    chapters.every((chapter) => isScrollShare(chapter.scrollShare))
  )
}
