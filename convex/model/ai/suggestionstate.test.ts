import { describe, expect, test } from 'vitest'

import {
  SUGGESTION_STATUSES,
  type SuggestionEvent,
  type SuggestionStatus,
  toSuggestionTransition,
} from './suggestionstate'

const MOVES: readonly [SuggestionStatus, SuggestionEvent, SuggestionStatus][] =
  [
    ['running', 'finish', 'ready'],
    ['running', 'fail', 'failed'],
    ['running', 'cancel', 'cancelled'],
    ['ready', 'accept', 'accepted'],
    ['ready', 'reject', 'rejected'],
    ['accepted', 'undo', 'ready'],
    ['failed', 'retry', 'running'],
    ['cancelled', 'retry', 'running'],
  ]

const REPEATS: readonly [SuggestionStatus, SuggestionEvent][] = [
  ['accepted', 'accept'],
  ['rejected', 'reject'],
  ['cancelled', 'cancel'],
  ['running', 'retry'],
]

const EVENTS: readonly SuggestionEvent[] = [
  'finish',
  'fail',
  'cancel',
  'accept',
  'reject',
  'undo',
  'retry',
]

describe('a suggestion moves along its states', () => {
  test.each(MOVES)('%s on %s becomes %s', (status, event, next) => {
    expect(toSuggestionTransition(status, event)).toEqual({
      kind: 'moved',
      status: next,
    })
  })

  test.each(REPEATS)(
    'a repeated command (%s, %s) changes nothing, so a double click is harmless',
    (status, event) => {
      expect(toSuggestionTransition(status, event)).toEqual({
        kind: 'unchanged',
      })
    },
  )

  test('every other event is refused, so a decided suggestion is never reopened by accident', () => {
    const allowed = new Set(
      [...MOVES, ...REPEATS].map(([status, event]) => `${status}/${event}`),
    )
    const refused = SUGGESTION_STATUSES.flatMap((status) =>
      EVENTS.filter((event) => !allowed.has(`${status}/${event}`)).map(
        (event) => toSuggestionTransition(status, event),
      ),
    )
    expect(refused.length).toBeGreaterThan(0)
    expect(refused.every(({ kind }) => kind === 'refused')).toBe(true)
  })

  test('a rejected suggestion can never be accepted or undone', () => {
    expect(toSuggestionTransition('rejected', 'accept').kind).toBe('refused')
    expect(toSuggestionTransition('rejected', 'undo').kind).toBe('refused')
  })
})
