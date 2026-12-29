import { Link } from '@astryxdesign/core/Link'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { Fragment } from 'react'

import { formatNoteCount } from '../../entities/note/format-note-count'
import { formatNoteDate } from '../../entities/note/format-note-date'
import type { NoteTopic } from '../../entities/note/note-query-options'
import { type Locale, toPathnameInLocale } from '../../shared/i18n/locale'
import { toMessagesFromLocale } from '../../shared/i18n/to-messages-from-locale'
import { useLocale } from '../../shared/i18n/use-locale'
import { useMessages } from '../../shared/i18n/use-messages'
import { NOTE_PAGE_COPY } from './note-page-copy'

const META_DOT = '·'

/**
 * A finger's room on a phone (44 px high, 32 wide) for each code, without
 * moving the line or covering a neighbour: the first code's area reaches
 * over the words before it, the last one's into the space after it, a
 * middle one's is 32 px around its code. On a phone only the codes take a
 * touch: the space between two would take the edge of the code before it.
 */
function toTouchArea(index: number, count: number) {
  const room =
    'max-lg:pointer-events-auto max-lg:inline-block max-lg:-my-3.5 max-lg:min-w-8 max-lg:py-3.5'
  if (index === 0) {
    return `${room} max-lg:-ml-6 max-lg:pl-6`
  }
  if (index === count - 1) {
    return `${room} max-lg:-mr-4.5`
  }
  return `${room} max-lg:-mx-0.5 max-lg:text-center`
}

/**
 * The line above a note's title: date, topic and reading time, and links
 * to the note in the other languages it is written in.
 */
export function NoteMeta({
  slug,
  publishedAt,
  topic,
  readingMinutes,
  otherLocales,
}: {
  slug: string
  publishedAt: number
  topic: NoteTopic
  readingMinutes: number
  otherLocales: readonly Locale[]
}) {
  const locale = useLocale()
  const { notes } = useMessages()
  const notePageCopy = NOTE_PAGE_COPY[locale]
  return (
    <Stack direction="horizontal" gap={3} wrap="wrap">
      <Text type="supporting" color="secondary">
        {formatNoteDate(publishedAt, locale)}
      </Text>
      <Text type="supporting" color="secondary" aria-hidden="true">
        {META_DOT}
      </Text>
      <Text type="supporting" color="secondary">
        {notes.readingTime(formatNoteCount(readingMinutes, locale))}
      </Text>
      <Text type="supporting" color="secondary" aria-hidden="true">
        {META_DOT}
      </Text>
      <Text type="supporting" color="secondary">
        {notes.topics[topic]}
      </Text>
      {otherLocales.length > 0 && (
        <Text type="supporting" color="secondary" aria-hidden="true">
          {META_DOT}
        </Text>
      )}
      {otherLocales.length > 0 && (
        <Text
          type="supporting"
          color="secondary"
          className="max-lg:pointer-events-none"
        >
          {notePageCopy.alsoIn}
          {otherLocales.map((otherLocale, index) => (
            <Fragment key={otherLocale}>
              {' '}
              <Link
                href={toPathnameInLocale(`/note/${slug}`, otherLocale)}
                type="inherit"
                color="primary"
                hasUnderline
                className={toTouchArea(index, otherLocales.length)}
              >
                {toMessagesFromLocale(otherLocale).language.code}
              </Link>
            </Fragment>
          ))}
        </Text>
      )}
    </Stack>
  )
}
