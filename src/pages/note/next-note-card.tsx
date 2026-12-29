import { Card } from '@astryxdesign/core/Card'
import { Link } from '@astryxdesign/core/Link'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import type { NotePage } from '../../entities/note/note-query-options'
import { NoteRuns } from '../../entities/note/note-runs'
import { pickNextNoteTranslation } from '../../entities/note/pick-note-translation'
import { useCursorLabel } from '../../features/motion/use-cursor-label'
import { toPathnameInLocale } from '../../shared/i18n/locale'
import { useLocale } from '../../shared/i18n/use-locale'
import { useMessages } from '../../shared/i18n/use-messages'
import { NOTE_PAGE_COPY } from './note-page-copy'

/** The link to the next older published note, in the reader's language. */
export function NextNoteCard({
  next,
}: {
  next: NonNullable<NotePage['next']>
}) {
  const locale = useLocale()
  const { notes } = useMessages()
  const readCursor = useCursorLabel('note', notes.readCursor)
  const notePageCopy = NOTE_PAGE_COPY[locale]
  const picked = pickNextNoteTranslation(next.translations, locale)
  if (picked.kind === 'missing') {
    return null
  }
  return (
    <Card padding={5} className="mt-1 border-transparent">
      <Stack>
        <Text type="supporting" color="secondary">
          {notePageCopy.nextNote}
        </Text>
        <Link
          href={toPathnameInLocale(`/note/${next.slug}`, locale)}
          data-cursor={readCursor}
          color="inherit"
          weight="bold"
          display="block"
          // A finger's 44px, without moving the title.
          className="-my-2.5 py-2.5"
        >
          <NoteRuns runs={picked.content.title} />
        </Link>
      </Stack>
    </Card>
  )
}
