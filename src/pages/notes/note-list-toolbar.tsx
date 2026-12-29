import { Link } from '@astryxdesign/core/Link'
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl'
import { Stack } from '@astryxdesign/core/Stack'

import { formatNoteCount } from '../../entities/note/format-note-count'
import { NOTE_FEED_PATH } from '../../entities/note/note-feed-path'
import type { NoteTopic } from '../../entities/note/note-query-options'
import { toPathnameInLocale } from '../../shared/i18n/locale'
import { useLocale } from '../../shared/i18n/use-locale'
import { useMessages } from '../../shared/i18n/use-messages'
import { Ritratto } from '../../shared/ui/ritratto'
import { NOTE_LIST_COPY } from './note-list-copy'
import { ALL_TOPICS, type TopicFilter } from './to-note-list-entries'

/** Above the list (mockup Note): the topic filter and the link to the feed. */
export function NoteListToolbar({
  topic,
  onTopicChange,
  counts,
  noteCount,
}: {
  topic: TopicFilter
  onTopicChange: (topic: TopicFilter) => void
  counts: ReadonlyMap<NoteTopic, number>
  noteCount: number
}) {
  const locale = useLocale()
  const { notes } = useMessages()
  const noteListCopy = NOTE_LIST_COPY[locale]
  const formatCount = (count: number) => formatNoteCount(count, locale)

  return (
    <Stack
      direction="horizontal"
      gap={4}
      justify="between"
      align="center"
      wrap="wrap"
      className="relative max-sm:flex-col max-sm:items-stretch lg:pr-62"
    >
      {/* Standing on the list's first line, at the row's end. */}
      <Stack className="absolute right-0 -bottom-8 hidden lg:flex">
        <Ritratto gesture="scrive" heightRem={15} />
      </Stack>
      <Stack className="absolute right-0 -bottom-8 sm:hidden">
        <Ritratto gesture="scrive" heightRem={8} />
      </Stack>
      {/* Under 1024px (mobile board) the topics scroll to the screen's edges. */}
      <Stack className="max-w-full overflow-x-auto max-lg:-mx-4 max-lg:max-w-none max-lg:px-4">
        <SegmentedControl
          className="w-max max-w-none p-hairline max-lg:*:min-h-11 max-lg:*:px-4"
          size="sm"
          label={noteListCopy.topicFilterLabel}
          value={topic}
          onChange={(value) => {
            onTopicChange(toTopicFilter(value, counts))
          }}
        >
          <SegmentedControlItem
            value={ALL_TOPICS}
            label={noteListCopy.topicOption(
              noteListCopy.allTopics,
              formatCount(noteCount),
            )}
          />
          {[...counts].map(([noteTopic, count]) => (
            <SegmentedControlItem
              key={noteTopic}
              value={noteTopic}
              label={noteListCopy.topicOption(
                notes.topics[noteTopic],
                formatCount(count),
              )}
            />
          ))}
        </SegmentedControl>
      </Stack>
      {/* A plain anchor: the feed is a file, not a page of the router. */}
      <Link
        as="a"
        href={toPathnameInLocale(NOTE_FEED_PATH, locale)}
        type="supporting"
        color="secondary"
        hasUnderline
        className="max-sm:mt-16 max-sm:self-start max-lg:inline-flex max-lg:min-h-11 max-lg:items-center"
      >
        {noteListCopy.feedLink}
      </Link>
    </Stack>
  )
}

function toTopicFilter(
  value: string,
  counts: ReadonlyMap<NoteTopic, number>,
): TopicFilter {
  return [...counts.keys()].find((topic) => topic === value) ?? ALL_TOPICS
}
