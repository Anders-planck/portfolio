import type { DocumentEdit } from '../../shared/convex/document-edit'
import {
  type DraftEditOf,
  type EditableDraftOf,
  editableDraftQueryOptions,
} from '../../shared/convex/editable-draft-query-options'
import type { Locale } from '../../shared/i18n/locale'

/** Home's chapters are one page document (ADR 0003): `page/home`. */
export const HOME_PAGE_DOCUMENT = { collection: 'page', key: 'home' } as const

export type EditablePageDraft = EditableDraftOf<'page'>
export type PageFields = EditablePageDraft['fields']
export type PageContent = EditablePageDraft['content']
export type ChapterFields = PageFields['chapters'][number]
export type ChapterCopy = PageContent['chapters'][number]
export type ChapterSource = ChapterFields['source']
export type Cta = ChapterCopy['ctas'][number]

/** One live-save edit: the whole chapter list and/or the whole copy of the locale. */
export type PageEdit = DocumentEdit<PageFields, PageContent>

/** The draft of Home's chapters in one locale. */
export function homePageDraftQueryOptions(locale: Locale) {
  return editableDraftQueryOptions(HOME_PAGE_DOCUMENT, locale)
}

/** The `saveDraft` edit for an edit of Home's chapters in `locale`. */
export function toDraftEditFromPageEdit(
  edit: PageEdit,
  locale: Locale,
): DraftEditOf<'page'> {
  return {
    ...HOME_PAGE_DOCUMENT,
    ...(edit.fields?.chapters === undefined
      ? {}
      : { fields: { chapters: edit.fields.chapters } }),
    ...(edit.content?.chapters === undefined
      ? {}
      : {
          localeEdit: { locale, content: { chapters: edit.content.chapters } },
        }),
  }
}

/** The copy a chapter starts from in a locale before its first edit. */
export function toEmptyChapterCopy(chapterKey: string): ChapterCopy {
  return { chapterKey, eyebrow: '', title: '', body: '', points: [], ctas: [] }
}

/**
 * The copy of every chapter in the locale on screen, in chapter order (pure):
 * a chapter with no copy there yet starts empty, so the editor always shows
 * and saves one record per chapter.
 */
export function toChapterCopies(
  { chapters }: PageFields,
  content: PageContent,
): ChapterCopy[] {
  return chapters.map(
    ({ key }) =>
      content.chapters.find((copy) => copy.chapterKey === key) ??
      toEmptyChapterCopy(key),
  )
}
