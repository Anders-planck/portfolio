import { expect, test } from 'vitest'

import type { Id } from '../../../convex/_generated/dataModel'
import { type ActivityEntry, toActivityText } from './to-activity-text'

// A release id as the entries carry it; the tests never call Convex.
const RELEASE = 'r1' as Id<'releases'>

const NONE = new Map<string, { at: number; note: string }>()

test('a publish is named by its note, or says how many documents went live', () => {
  const publish: ActivityEntry = {
    kind: 'published',
    releaseId: RELEASE,
    documentCount: 3,
  }

  expect(
    toActivityText(publish, new Map([['r1', { at: 0, note: 'Numeri' }]])),
  ).toEqual({ title: 'Pubblicazione', detail: 'Numeri · 3 documenti' })
  expect(toActivityText(publish, NONE).detail).toBe('3 documenti')
  expect(toActivityText({ ...publish, documentCount: 1 }, NONE).detail).toBe(
    '1 documento',
  )
})

test('a failed scheduled release says why', () => {
  const failed = (reason: 'rules' | 'conflict' | 'trash') =>
    toActivityText(
      { kind: 'schedule-failed', releaseId: RELEASE, reason },
      NONE,
    )

  expect(failed('rules')).toEqual({
    title: 'Pubblicazione programmata non riuscita',
    detail: 'I controlli la bloccano',
  })
  expect(failed('conflict').detail).toBe('C’erano contenuti più recenti')
  expect(failed('trash').detail).toBe('Un file era nel Cestino')
})

test('a rollback names the release it went back to when the list reaches it', () => {
  const rolledBack: ActivityEntry = {
    kind: 'rolled-back',
    releaseId: RELEASE,
    restoredReleaseId: RELEASE,
  }

  expect(
    toActivityText(rolledBack, new Map([['r1', { at: 0, note: '' }]])).detail,
  ).toContain('Com’era dopo il')
  expect(toActivityText(rolledBack, NONE)).toEqual({
    title: 'Sito riportato indietro',
    detail: 'A una pubblicazione precedente',
  })
})

test('a document event names the document by its kind and key', () => {
  expect(
    toActivityText(
      { kind: 'moved-to-trash', collection: 'project', key: 'sdk' },
      NONE,
    ),
  ).toEqual({ title: 'Eliminato', detail: 'Progetto «sdk»' })
})

test('a rule change names the rule, a term change never names the term', () => {
  expect(
    toActivityText({ kind: 'rule-setting-changed', rule: 'placeholder' }, NONE),
  ).toEqual({ title: 'Regola cambiata', detail: 'Segnaposto' })
  expect(toActivityText({ kind: 'reserved-term-added' }, NONE)).toEqual({
    title: 'Termine riservato aggiunto',
    detail: 'Il termine non è mostrato',
  })
})

test('session events say how many sessions ended', () => {
  const ended = (sessionCount: number) =>
    toActivityText({ kind: 'all-sessions-revoked', sessionCount }, NONE).detail

  expect(ended(2)).toBe('2 sessioni')
  expect(ended(1)).toBe('1 sessione')
})

test('a document whose name is known is said by it', () => {
  const trashed = (collection: 'project' | 'page', title: string) =>
    toActivityText(
      { kind: 'moved-to-trash', collection, key: 'abc' },
      NONE,
      title,
    ).detail

  expect(trashed('project', 'Expo')).toBe('Progetto «Expo»')
  expect(trashed('page', 'Pagina · Home')).toBe('Pagina · Home')
})

test('a document deleted for good is named like one sent to the Cestino', () => {
  expect(
    toActivityText(
      {
        kind: 'deleted-forever',
        collection: 'note',
        key: 'abc',
        title: 'Appunto',
      },
      NONE,
      'Appunto',
    ),
  ).toEqual({ title: 'Eliminato per sempre', detail: 'Nota «Appunto»' })
})

test('a media is said by its file name', () => {
  const said = (kind: Extract<ActivityEntry, { fileName: string }>['kind']) =>
    toActivityText({ kind, fileName: 'bussola-chat.png' }, NONE)

  expect(said('media-moved-to-trash')).toEqual({
    title: 'Eliminato',
    detail: 'Media «bussola-chat.png»',
  })
  expect(said('media-restored-from-trash')).toEqual({
    title: 'Ripristinato',
    detail: 'Media «bussola-chat.png»',
  })
  expect(said('media-deleted-forever')).toEqual({
    title: 'Eliminato per sempre',
    detail: 'Media «bussola-chat.png»',
  })
})
