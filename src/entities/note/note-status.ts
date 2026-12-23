import { CMS_NOTE_MESSAGES } from '../../shared/i18n/cms-note-messages'
import type { NotePublication } from './note-draft'

const STATUSES = {
  draft: { tone: 'muted', color: 'default' },
  scheduled: { tone: 'info', color: 'blue' },
  published: { tone: 'ok', color: 'green' },
} as const

const LONG_DATE = new Intl.DateTimeFormat('it-IT', { dateStyle: 'long' })

/** The word and colour of where a note stands. */
export function toNoteStatus({ kind }: NotePublication) {
  return { ...STATUSES[kind], label: CMS_NOTE_MESSAGES.status[kind] }
}

/** The publication day as the panels say it: "24 novembre 2026". */
export function toLongDate(epochMs: number) {
  return LONG_DATE.format(epochMs)
}
