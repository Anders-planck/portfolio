import type { ISODateTimeString } from '@astryxdesign/core/DateTimeInput'
import { useState } from 'react'

import { usePublishDraft } from '../../entities/release/use-publish-draft'

/**
 * A note's publish and the time picked to schedule it. It lives above the
 * panel, so closing it loses neither the picked time nor the request a lost
 * answer must be sent again with (DATA-06).
 */
export function useNotePublishing(noteKey: string) {
  const publishing = usePublishDraft({ collection: 'note', key: noteKey })
  const [dateTime, setDateTime] = useState<ISODateTimeString | undefined>(
    undefined,
  )
  return { ...publishing, dateTime, setDateTime }
}

export type NotePublishing = ReturnType<typeof useNotePublishing>
