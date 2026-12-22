import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { useSuspenseQuery } from '@tanstack/react-query'
import { useState } from 'react'

import { formatNoteCount } from '../../entities/note/format-note-count'
import { formatNoteDate } from '../../entities/note/format-note-date'
import { publishedNotesQueryOptions } from '../../entities/note/note-query-options'
import { useCursorLabel } from '../../features/motion/use-cursor-label'
import { toPathnameInLocale } from '../../shared/i18n/locale'
import { useLocale } from '../../shared/i18n/use-locale'
import { useMessages } from '../../shared/i18n/use-messages'
import { NOTE_LIST_COPY } from './note-list-copy'
import { NoteListToolbar } from './note-list-toolbar'
import { NoteRow } from './note-row'
import {
  ALL_TOPICS,
  countNotesByTopic,
  toNoteListEntries,
  type TopicFilter,
} from './to-note-list-entries'

/**
 * Note: the published notes, newest first, each in the reader's language
 * or its fallback, with a topic filter whose counts are published notes
 * only (resolution 12). The route loader fills the query, so it never waits.
 */
export function NotesPage() {
  const locale = useLocale()
  const { notes } = useMessages()
  const readCursor = useCursorLabel('note', notes.readCursor)
  const noteListCopy = NOTE_LIST_COPY[locale]
  const { data: cards } = useSuspenseQuery(publishedNotesQueryOptions())
  const [topic, setTopic] = useState<TopicFilter>(ALL_TOPICS)
  const entries = toNoteListEntries(cards, locale)
  const counts = countNotesByTopic(entries)
  const shown = entries.filter(
    (entry) => topic === ALL_TOPICS || entry.topic === topic,
  )

  return (
    <Stack
      gap={8}
      className="mx-auto w-full max-w-272 px-4 pt-8 pb-12 lg:px-8 lg:pt-9"
    >
      <Stack gap={3}>
        <Heading
          level={1}
          type="display-2"
          className="font-extrabold motion-safe:animate-hero-rise max-lg:text-4xl max-lg:leading-none max-lg:tracking-section-title"
        >
          {notes.title}
        </Heading>
        <Text
          as="p"
          size="lg"
          color="secondary"
          display="block"
          className="max-w-160"
        >
          {notes.intro}
        </Text>
      </Stack>
      {entries.length === 0 ? (
        <EmptyState title={noteListCopy.emptyTitle} headingLevel={2} />
      ) : (
        <Stack gap={8}>
          <NoteListToolbar
            topic={topic}
            onTopicChange={setTopic}
            counts={counts}
            noteCount={entries.length}
          />
          {shown.length === 0 ? (
            <EmptyState title={noteListCopy.emptyTopicTitle} headingLevel={2} />
          ) : (
            <Stack
              as="ol"
              gap={0}
              className="list-none border-t border-border p-0"
            >
              {shown.map((entry, entryIndex) => (
                <NoteRow
                  entranceIndex={entryIndex}
                  key={entry.slug}
                  entry={entry}
                  href={toPathnameInLocale(`/note/${entry.slug}`, locale)}
                  date={formatNoteDate(entry.publishedAt, locale)}
                  meta={notes.cardMeta(
                    notes.topics[entry.topic],
                    notes.readingTime(
                      formatNoteCount(entry.readingMinutes, locale),
                    ),
                  )}
                  status={noteListCopy.published}
                  cursorLabel={readCursor}
                />
              ))}
            </Stack>
          )}
        </Stack>
      )}
    </Stack>
  )
}
