import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Heading } from '@astryxdesign/core/Heading'
import { Link } from '@astryxdesign/core/Link'
import { Outline } from '@astryxdesign/core/Outline'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { useSuspenseQuery } from '@tanstack/react-query'
import { useRef } from 'react'

import { NoteBody } from '../../entities/note/note-body'
import { publishedNoteQueryOptions } from '../../entities/note/note-query-options'
import { NoteRuns } from '../../entities/note/note-runs'
import { pickNotePageTranslation } from '../../entities/note/pick-note-translation'
import { toPathnameInLocale } from '../../shared/i18n/locale'
import { TranslationFallbackNotice } from '../../shared/i18n/translation-fallback-notice'
import { useLocale } from '../../shared/i18n/use-locale'
import { useMessages } from '../../shared/i18n/use-messages'
import { NextNoteCard } from './next-note-card'
import { NoteMeta } from './note-meta'
import { NOTE_PAGE_COPY } from './note-page-copy'
import { ReadingBar } from './reading-bar'
import { useReadingProgress } from './use-reading-progress'

/** Before the way back to the list (mockup Nota). */
const BACK_ARROW = '← '

/**
 * Nota: one published note in the reader's language or its fallback (with
 * the notice), an Outline that follows the reading, a reading ProgressBar
 * and the next older published note. The route loader fills the query; a
 * note unpublished while open shows the empty state.
 */
export function NotePage({ slug }: { slug: string }) {
  const locale = useLocale()
  const { notFound } = useMessages()
  const notePageCopy = NOTE_PAGE_COPY[locale]
  const { data: note } = useSuspenseQuery(publishedNoteQueryOptions(slug))
  const articleRef = useRef<HTMLElement>(null)
  const percentRead = useReadingProgress(articleRef)
  const picked =
    note === null ? null : pickNotePageTranslation(note.translations, locale)

  if (note === null || picked === null || picked.kind === 'missing') {
    return (
      <Stack padding={8}>
        <EmptyState title={notFound.title} headingLevel={1} />
      </Stack>
    )
  }
  const translation = picked.content
  const otherLocales = note.translations
    .map((entry) => entry.locale)
    .filter((entryLocale) => entryLocale !== translation.locale)

  return (
    <Stack className="mx-auto grid w-full max-w-336 grid-cols-1 gap-12 px-8 pt-8 pb-12 lg:grid-cols-[15rem_minmax(0,44rem)] lg:justify-center">
      <ReadingBar label={notePageCopy.progressLabel} percent={percentRead} />
      <Stack gap={1} className="lg:sticky lg:top-header lg:self-start lg:pt-6">
        <Link
          href={toPathnameInLocale('/note', locale)}
          color="secondary"
          className="mb-4"
        >
          <Text size="sm" color="inherit" aria-hidden="true">
            {BACK_ARROW}
          </Text>
          <Text size="sm" color="inherit">
            {notePageCopy.backToNotes}
          </Text>
        </Link>
        {translation.outline.length > 0 && (
          <Text size="sm" weight="bold" className="mb-1">
            {notePageCopy.outlineLabel}
          </Text>
        )}
        {translation.outline.length > 0 && (
          <Outline
            label={notePageCopy.outlineLabel}
            items={translation.outline}
            density="compact"
          />
        )}
      </Stack>
      <Stack as="article" ref={articleRef} gap={5}>
        {picked.kind === 'fallback' && (
          <TranslationFallbackNotice shownLocale={picked.locale} />
        )}
        <NoteMeta
          slug={slug}
          publishedAt={note.publishedAt}
          topic={note.topic}
          readingMinutes={translation.readingMinutes}
          otherLocales={otherLocales}
        />
        <Heading level={1} type="display-3" className="font-extrabold">
          <NoteRuns runs={translation.title} />
        </Heading>
        <Text as="p" size="lg" color="secondary" display="block">
          <NoteRuns runs={translation.summary} />
        </Text>
        <NoteBody
          blocks={translation.blocks}
          locale={picked.toGroupLocale('body') ?? picked.locale}
        />
        {note.next !== null && <NextNoteCard next={note.next} />}
      </Stack>
    </Stack>
  )
}
