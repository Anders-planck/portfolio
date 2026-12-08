import { describe, expect, test } from 'vitest'

import { toTextHash, toTranslationState } from './status'

const SOURCE = 'Se nessuno controlla, l’agente sbaglia.'
const TEXT = 'When nobody checks, the agent gets it wrong.'

function createMark(
  overrides: Partial<{
    sourceText: string
    text: string
    state: 'to-review' | 'reviewed'
  }> = {},
) {
  const { sourceText = SOURCE, text = TEXT, state = 'reviewed' } = overrides
  return {
    field: 'body',
    sourceHash: toTextHash(sourceText),
    textHash: toTextHash(text),
    state,
  }
}

describe('toTextHash', () => {
  test('is the same for the same text and differs when one character changes', () => {
    expect(toTextHash(SOURCE)).toBe(toTextHash(SOURCE))
    expect(toTextHash(SOURCE)).not.toBe(toTextHash(`${SOURCE}.`))
  })
})

describe('toTranslationState', () => {
  test('a field nobody wrote in the locale is missing, whatever the mark says', () => {
    expect(
      toTranslationState({ source: SOURCE, text: '  ', mark: createMark() }),
    ).toBe('missing')
  })

  test('a translation nobody marked is to review', () => {
    expect(
      toTranslationState({ source: SOURCE, text: TEXT, mark: undefined }),
    ).toBe('to-review')
  })

  test('a translation marked as a draft is to review', () => {
    expect(
      toTranslationState({
        source: SOURCE,
        text: TEXT,
        mark: createMark({ state: 'to-review' }),
      }),
    ).toBe('to-review')
  })

  test('a translation reviewed against the current source is reviewed', () => {
    expect(
      toTranslationState({ source: SOURCE, text: TEXT, mark: createMark() }),
    ).toBe('reviewed')
  })

  test('a reviewed translation whose Italian source changed since is stale', () => {
    expect(
      toTranslationState({
        source: `${SOURCE} Sempre.`,
        text: TEXT,
        mark: createMark(),
      }),
    ).toBe('stale')
  })

  test('a draft whose Italian source changed since is stale too', () => {
    expect(
      toTranslationState({
        source: `${SOURCE} Sempre.`,
        text: TEXT,
        mark: createMark({ state: 'to-review' }),
      }),
    ).toBe('stale')
  })

  test('a text edited after the review is to review again, not reviewed', () => {
    expect(
      toTranslationState({
        source: SOURCE,
        text: `${TEXT} Always.`,
        mark: createMark(),
      }),
    ).toBe('to-review')
  })
})
