import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { useSuspenseQuery } from '@tanstack/react-query'
import { useRef } from 'react'

import { NoteBody } from '../../entities/note/note-body'
import { publishedNoteQueryOptions } from '../../entities/note/note-query-options'
import { NoteRuns } from '../../entities/note/note-runs'
import { pickNotePageTranslation } from '../../entities/note/pick-note-translation'
import { useMotionSettings } from '../../features/motion/use-motion-settings'
import { useReveal } from '../../features/motion/use-reveal'
import { type Locale, LOCALES } from '../../shared/i18n/locale'
import { TranslationFallbackNotice } from '../../shared/i18n/translation-fallback-notice'
import { useLocale } from '../../shared/i18n/use-locale'
import { useMessages } from '../../shared/i18n/use-messages'
import { NextNoteCard } from './next-note-card'
import { NoteContents } from './note-contents'
import { NoteEnding } from './note-ending'
import { NoteMeta } from './note-meta'
import { NOTE_PAGE_COPY } from './note-page-copy'
import { ReadingBar } from './reading-bar'
import { useReadingProgress } from './use-reading-progress'

/**
 * The `lang` of a text the page shows from another language than its own,
 * so it is read with that language's voice. Spread, as `Heading` passes
 * `lang` on but does not type it.
 */
function toLanguageMark(textLocale: Locale | null, pageLocale: Locale) {
  return textLocale === null || textLocale === pageLocale
    ? {}
    : { lang: textLocale }
}

/**
 * Nota: one published note in the reader's language or its fallback (with
 * the notice), an Outline that follows the reading, a reading line
 * and the next older published note. The route loader fills the query; a
 * note unpublished while open shows the empty state.
 */
export function NotePage({ slug }: { slug: string }) {
  const locale = useLocale()
  const caseRef = useReveal<HTMLDivElement>()
  const { notFound } = useMessages()
  const notePageCopy = NOTE_PAGE_COPY[locale]
  const { data: note } = useSuspenseQuery(publishedNoteQueryOptions(slug))
  const articleRef = useRef<HTMLElement>(null)
  const percentRead = useReadingProgress(articleRef)
  const { knobs } = useMotionSettings()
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
  // In the language menu's order, not the database's.
  const otherLocales = LOCALES.filter(
    (other) =>
      other !== locale &&
      note.translations.some((entry) => entry.locale === other),
  )

  return (
    <Stack className="mx-auto grid w-full max-w-320 grid-cols-1 gap-12 px-8 pt-7 pb-12 max-lg:gap-0 max-lg:px-4 max-lg:pt-3 lg:grid-cols-[15rem_minmax(0,44rem)] lg:justify-center">
      {knobs.isReadingBarOn && (
        <ReadingBar label={notePageCopy.progressLabel} percent={percentRead} />
      )}
      <NoteContents
        outline={translation.outline}
        {...toLanguageMark(picked.toGroupLocale('body'), locale)}
      />
      <Stack as="article" ref={articleRef} gap={5}>
        {picked.kind === 'fallback' && (
          <TranslationFallbackNotice shownLocale={picked.locale} isInline />
        )}
        <NoteMeta
          slug={slug}
          publishedAt={note.publishedAt}
          topic={note.topic}
          readingMinutes={translation.readingMinutes}
          otherLocales={otherLocales}
        />
        <Heading
          level={1}
          type="display-3"
          className="font-extrabold tracking-note-title motion-safe:animate-hero-rise max-lg:text-3xl max-lg:leading-section-title"
          {...toLanguageMark(picked.toGroupLocale('title'), locale)}
        >
          <NoteRuns runs={translation.title} />
        </Heading>
        <NoteBody
          caseRef={caseRef}
          blocks={translation.blocks}
          locale={picked.toGroupLocale('body') ?? picked.locale}
          {...toLanguageMark(picked.toGroupLocale('body'), locale)}
        />
        <NoteEnding />
        {note.next !== null && <NextNoteCard next={note.next} />}
      </Stack>
    </Stack>
  )
}
