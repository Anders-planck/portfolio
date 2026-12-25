import type { Locale } from '../../shared/i18n/locale'
import {
  type PickedFields,
  pickTranslationFields,
} from '../../shared/i18n/pick-translation-fields'
import type {
  NoteCard,
  NotePage,
  NotePageTranslation,
} from './note-query-options'

type CardTranslation = NoteCard['translations'][number]
type NextTranslation = NonNullable<NotePage['next']>['translations'][number]

function hasRuns(runs: readonly unknown[]): boolean {
  return runs.length > 0
}

const TITLE_GROUP = {
  name: 'title',
  keys: ['title'],
  isWritten: ({ title }: { title: readonly unknown[] }) => hasRuns(title),
} as const

const SUMMARY_GROUP = {
  name: 'summary',
  keys: ['summary'],
  isWritten: ({ summary }: { summary: readonly unknown[] }) => hasRuns(summary),
} as const

const READING_GROUP = {
  name: 'reading',
  keys: ['readingMinutes'],
  isWritten: ({ readingMinutes }: { readingMinutes: number }) =>
    readingMinutes > 0,
} as const

const BODY_GROUP = {
  name: 'body',
  keys: ['blocks', 'outline', 'readingMinutes'],
  isWritten: ({ blocks }: { blocks: readonly unknown[] }) => hasRuns(blocks),
} as const

/**
 * What the Note list shows of a note in `locale`, one field at a time: the
 * title, the summary and the reading time each come from the first locale
 * (the reader's, then English, then Italian) that wrote them, so a
 * translation with only a title still shows it, and the rest falls back.
 */
export function pickNoteCardTranslation(
  translations: readonly CardTranslation[],
  locale: Locale,
): PickedFields<CardTranslation, 'title' | 'summary' | 'reading'> {
  return pickTranslationFields<
    CardTranslation,
    'title' | 'summary' | 'reading'
  >(translations, locale, [TITLE_GROUP, SUMMARY_GROUP, READING_GROUP])
}

/**
 * What the Nota page shows, one field at a time: the title, the summary (for
 * the page's head) and the body (its blocks, outline and reading time
 * together). Whether it is a fallback, and in which language, follows the
 * title and the body only: the page never shows the summary.
 */
export function pickNotePageTranslation(
  translations: readonly NotePageTranslation[],
  locale: Locale,
): PickedFields<NotePageTranslation, 'title' | 'summary' | 'body'> {
  const picked = pickTranslationFields<
    NotePageTranslation,
    'title' | 'summary' | 'body'
  >(translations, locale, [TITLE_GROUP, SUMMARY_GROUP, BODY_GROUP])
  const shown = pickTranslationFields<NotePageTranslation, 'title' | 'body'>(
    translations,
    locale,
    [TITLE_GROUP, BODY_GROUP],
  )
  return picked.kind === 'missing' || shown.kind === 'missing'
    ? picked
    : {
        ...picked,
        kind: shown.kind,
        locale: shown.locale,
        content: { ...picked.content, locale: shown.locale },
      }
}

/** The title the link to the next note shows, in the reader's language or its fallback. */
export function pickNextNoteTranslation(
  translations: readonly NextTranslation[],
  locale: Locale,
): PickedFields<NextTranslation, 'title'> {
  return pickTranslationFields<NextTranslation, 'title'>(translations, locale, [
    TITLE_GROUP,
  ])
}
