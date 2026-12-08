import { expect, test } from 'vitest'

import type { Id } from '../../../convex/_generated/dataModel'
import { type ActivityEntry, toActivityText } from './to-activity-text'

// A release id as the entries carry it; the tests never call Convex.
const RELEASE = 'r1' as Id<'releases'>

const NO_TIMES = new Map<string, number>()

test('a publish says how many documents went live', () => {
  expect(
    toActivityText(
      { kind: 'published', releaseId: RELEASE, documentCount: 3 },
      NO_TIMES,
    ),
  ).toBe('Pubblicati 3 documenti')
})

test('a publish of one document is said in the singular', () => {
  expect(
    toActivityText(
      { kind: 'published', releaseId: RELEASE, documentCount: 1 },
      NO_TIMES,
    ),
  ).toBe('Pubblicato 1 documento')
})

test('a failed scheduled release says why', () => {
  expect(
    toActivityText(
      { kind: 'schedule-failed', releaseId: RELEASE, reason: 'rules' },
      NO_TIMES,
    ),
  ).toBe('Pubblicazione programmata non riuscita: i controlli la bloccano')
  expect(
    toActivityText(
      { kind: 'schedule-failed', releaseId: RELEASE, reason: 'conflict' },
      NO_TIMES,
    ),
  ).toBe(
    'Pubblicazione programmata non riuscita: c’erano contenuti più recenti',
  )
})

test('a rollback names the release it went back to when the list reaches it', () => {
  const rolledBack: ActivityEntry = {
    kind: 'rolled-back',
    releaseId: RELEASE,
    restoredReleaseId: RELEASE,
  }

  expect(toActivityText(rolledBack, new Map([['r1', 0]]))).toContain(
    'Sito riportato a com’era dopo il',
  )
  expect(toActivityText(rolledBack, NO_TIMES)).toBe(
    'Sito riportato a una pubblicazione precedente',
  )
})

test('a document event names the document by its kind and key', () => {
  expect(
    toActivityText(
      { kind: 'moved-to-trash', collection: 'project', key: 'sdk' },
      NO_TIMES,
    ),
  ).toBe('Eliminato: Progetto · sdk')
})

test('a rule change names the rule, a term change never names the term', () => {
  expect(
    toActivityText(
      { kind: 'rule-setting-changed', rule: 'placeholder' },
      NO_TIMES,
    ),
  ).toBe('Regola modificata: Segnaposto')
  expect(toActivityText({ kind: 'reserved-term-added' }, NO_TIMES)).toBe(
    'Termine riservato aggiunto',
  )
})

test('session events say how many sessions ended', () => {
  expect(
    toActivityText({ kind: 'all-sessions-revoked', sessionCount: 2 }, NO_TIMES),
  ).toBe('Terminate tutte le sessioni (2)')
})
