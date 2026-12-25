import type { ChapterCopy } from '../../entities/page/page-draft'

/** The labels with a length limit (`home.getEditorLimits`). */
const LABEL_FIELDS = ['eyebrow', 'indexLabel'] as const

/** A chapter's labels typed past their limit: shown, marked, never saved. */
export type HeldLabels = Partial<
  Pick<ChapterCopy, (typeof LABEL_FIELDS)[number]>
>

/**
 * The labels held back in one locale, by chapter key: the page keeps one per
 * locale, because switching locale remounts the editor with the saved copy.
 */
export type HeldCopies = Readonly<Record<string, HeldLabels>>

/**
 * The labels held back once `edit` is typed into a chapter (pure): a label
 * past `maxLength` is held, one back within it is let go. Chapters with
 * nothing held drop out.
 */
export function toHeldCopies(
  held: HeldCopies,
  chapterKey: string,
  edit: Partial<ChapterCopy>,
  maxLength: number,
): HeldCopies {
  const labels = LABEL_FIELDS.flatMap((field) => {
    const value = field in edit ? edit[field] : held[chapterKey]?.[field]
    return value !== undefined && value.length > maxLength
      ? [[field, value] as const]
      : []
  })
  const others = Object.entries(held).filter(([key]) => key !== chapterKey)
  return Object.fromEntries(
    labels.length === 0
      ? others
      : [...others, [chapterKey, Object.fromEntries(labels)]],
  )
}

/** What of `edit` can be saved: everything but the labels held back. */
export function toSavedCopyEdit(
  edit: Partial<ChapterCopy>,
  held: HeldLabels | undefined,
): Partial<ChapterCopy> {
  return Object.fromEntries(
    Object.entries(edit).filter(([field]) => !(field in (held ?? {}))),
  )
}
