import { expect, test } from 'vitest'

import { CMS_NOTE_MESSAGES } from '../../shared/i18n/cms-note-messages'
import { toLongDate, toNoteStatus } from './note-status'

test('each publication state has its own word and colour', () => {
  expect(toNoteStatus({ kind: 'draft' })).toEqual({
    tone: 'muted',
    color: 'default',
    label: CMS_NOTE_MESSAGES.status.draft,
  })
  expect(toNoteStatus({ kind: 'scheduled', scheduledAt: 0 })).toEqual({
    tone: 'info',
    color: 'blue',
    label: CMS_NOTE_MESSAGES.status.scheduled,
  })
  expect(
    toNoteStatus({ kind: 'published', publishedAt: 0, scheduledEditAt: null }),
  ).toEqual({
    tone: 'ok',
    color: 'green',
    label: CMS_NOTE_MESSAGES.status.published,
  })
})

test('the publication day is written out in Italian', () => {
  expect(toLongDate(new Date(2026, 10, 24, 12).getTime())).toBe(
    '24 novembre 2026',
  )
})
