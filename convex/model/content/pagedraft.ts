import { type Infer, v } from 'convex/values'

import type { Doc, Id } from '../../_generated/dataModel'
import type { MutationCtx, QueryCtx } from '../../_generated/server'
import { type Locale, LOCALES, localeValidator } from './locales'
import {
  areChapterLabelsInLimits,
  arePageFieldsValid,
  type ChapterContentFields,
  MAX_PAGE_CHAPTERS,
  pageContentFieldsValidator,
  type PageFields,
  pageFieldsValidator,
} from './page'
import type { SnapshotOf } from './snapshot'

/**
 * A live-save edit to a page: the whole chapter list (order, share,
 * visibility, source) and/or the whole copy of one locale. Whole values,
 * because a reorder moves every chapter at once.
 */
export const pageDraftEditValidator = v.object({
  collection: v.literal('page'),
  key: v.string(),
  fields: v.optional(pageFieldsValidator),
  localeEdit: v.optional(
    v.object({ locale: localeValidator, content: pageContentFieldsValidator }),
  ),
})
export type PageDraftEdit = Infer<typeof pageDraftEditValidator>

/**
 * Applies a live-save edit to a page draft, creating it if needed. Chapters
 * left out of a new list are deleted with their copy. The CMS sends only
 * lists it can show, so an invalid list or copy for a chapter the page does
 * not have is a bug or a forged call: it throws and nothing is saved.
 */
export async function savePageDraftEdit(
  ctx: MutationCtx,
  edit: PageDraftEdit,
  savedAt: number,
) {
  if (edit.fields !== undefined && !arePageFieldsValid(edit.fields)) {
    throw new Error('Invalid chapter list')
  }
  // The CMS holds back a label over its limit, so one here is a bug or a
  // forged call.
  if (
    edit.localeEdit !== undefined &&
    !areChapterLabelsInLimits(edit.localeEdit.content)
  ) {
    throw new Error('Chapter labels over their limit')
  }
  const page = await findOrCreatePage(ctx, edit.key, savedAt)
  if (edit.fields !== undefined) {
    await saveChapterList(ctx, page._id, edit.fields, savedAt)
  }
  if (edit.localeEdit !== undefined) {
    await saveChapterCopy(ctx, page._id, edit.localeEdit, savedAt)
  }
  const revision = page.revision + 1
  await ctx.db.patch(page._id, { revision, updatedAt: savedAt })
  return { revision }
}

/** The draft row of a page (its revision and save time), or null. */
export function findPageDraft(ctx: QueryCtx, key: string) {
  return ctx.db
    .query('pages')
    .withIndex('by_key', (query) => query.eq('key', key))
    .unique()
}

/** The current page draft as a snapshot (chapters in order), or null. */
export async function readPageDraftSnapshot(
  ctx: QueryCtx,
  key: string,
): Promise<SnapshotOf<'page'> | null> {
  const page = await findPageDraft(ctx, key)
  if (page === null) {
    return null
  }
  const chapters = await readChapters(ctx, page._id)
  const chaptersWithCopies = await Promise.all(
    chapters.map(async (chapter) => ({
      chapter,
      copies: await readChapterCopies(ctx, chapter._id),
    })),
  )
  const content = LOCALES.map((locale) => ({
    locale,
    chapters: chaptersWithCopies.flatMap(({ chapter, copies }) =>
      copies
        .filter((record) => record.locale === locale)
        .map((record) => toChapterContentFromRecord(record, chapter.key)),
    ),
  })).filter((entry) => entry.chapters.length > 0)
  return {
    collection: 'page',
    key,
    fields: { chapters: chapters.map(toChapterFieldsFromRow) },
    content,
  }
}

function toChapterFieldsFromRow({
  key,
  scrollShare,
  isVisible,
  source,
}: Doc<'chapters'>) {
  return { key, scrollShare, isVisible, source }
}

function toChapterContentFromRecord(
  { eyebrow, indexLabel, title, body, points, ctas }: Doc<'chapterContent'>,
  chapterKey: string,
): ChapterContentFields {
  const copy = { chapterKey, eyebrow, title, body, points, ctas }
  return indexLabel === undefined ? copy : { ...copy, indexLabel }
}

function readChapters(ctx: QueryCtx, pageId: Id<'pages'>) {
  return ctx.db
    .query('chapters')
    .withIndex('by_page_and_order', (query) => query.eq('pageId', pageId))
    .take(MAX_PAGE_CHAPTERS)
}

function readChapterCopies(ctx: QueryCtx, chapterId: Id<'chapters'>) {
  return ctx.db
    .query('chapterContent')
    .withIndex('by_chapter_and_locale', (query) =>
      query.eq('chapterId', chapterId),
    )
    .take(LOCALES.length)
}

async function findOrCreatePage(
  ctx: MutationCtx,
  key: string,
  savedAt: number,
) {
  const existing = await findPageDraft(ctx, key)
  if (existing !== null) {
    return existing
  }
  const page = { key, revision: 0, updatedAt: savedAt }
  const pageId = await ctx.db.insert('pages', page)
  return { _id: pageId, ...page }
}

async function saveChapterList(
  ctx: MutationCtx,
  pageId: Id<'pages'>,
  { chapters }: PageFields,
  savedAt: number,
) {
  const existing = await readChapters(ctx, pageId)
  const keys = new Set(chapters.map((chapter) => chapter.key))
  for (const removed of existing.filter((row) => !keys.has(row.key))) {
    for (const copy of await readChapterCopies(ctx, removed._id)) {
      await ctx.db.delete(copy._id)
    }
    await ctx.db.delete(removed._id)
  }
  for (const [order, chapter] of chapters.entries()) {
    const row = existing.find((candidate) => candidate.key === chapter.key)
    if (row === undefined) {
      await ctx.db.insert('chapters', {
        pageId,
        order,
        ...chapter,
        updatedAt: savedAt,
      })
    } else {
      await ctx.db.patch(row._id, { order, ...chapter, updatedAt: savedAt })
    }
  }
}

async function saveChapterCopy(
  ctx: MutationCtx,
  pageId: Id<'pages'>,
  edit: { locale: Locale; content: { chapters: ChapterContentFields[] } },
  savedAt: number,
) {
  const chapters = await readChapters(ctx, pageId)
  for (const { chapterKey, ...copy } of edit.content.chapters) {
    const chapter = chapters.find((row) => row.key === chapterKey)
    if (chapter === undefined) {
      throw new Error(`The page has no chapter "${chapterKey}"`)
    }
    const record = (await readChapterCopies(ctx, chapter._id)).find(
      (candidate) => candidate.locale === edit.locale,
    )
    if (record === undefined) {
      await ctx.db.insert('chapterContent', {
        chapterId: chapter._id,
        locale: edit.locale,
        ...copy,
        updatedAt: savedAt,
      })
    } else {
      await ctx.db.patch(record._id, { ...copy, updatedAt: savedAt })
    }
  }
}
