import { describe, expect, test } from 'vitest'

import { checkProposal, type ProposalCheckInput } from './proposalcheck'

const BASE: ProposalCheckInput = {
  text: 'Un modulo che autentica l’app.',
  source: 'Un modulo Expo che autentica l’app con un certificato.',
  mode: 'rewrite',
  knownMetricKeys: new Set(['sdk-commits']),
  hasReservedTerm: () => false,
}

function check(edit: Partial<ProposalCheckInput>) {
  return checkProposal({ ...BASE, ...edit })
}

describe('a proposal is stored only when it passes the publish rules', () => {
  test('clean text passes and is returned trimmed', () => {
    expect(check({ text: '  Testo pulito.  ' })).toEqual({
      kind: 'passed',
      text: 'Testo pulito.',
    })
  })

  test('an empty proposal is refused', () => {
    expect(check({ text: '   ' })).toEqual({ kind: 'refused', reason: 'empty' })
  })

  test('a free number is refused: no figure outside a metric reference', () => {
    expect(check({ text: 'Lo usano 4 app.' })).toEqual({
      kind: 'refused',
      reason: 'free-numeral',
    })
  })

  test('a placeholder left in the text is refused', () => {
    expect(check({ text: 'Lo usa [nome cliente].' })).toEqual({
      kind: 'refused',
      reason: 'placeholder',
    })
  })

  test('a reserved term is refused, the reply never names it', () => {
    const outcome = check({
      text: 'Parla di segreto.',
      hasReservedTerm: (text) => text.includes('segreto'),
    })
    expect(outcome).toEqual({ kind: 'refused', reason: 'reserved-term' })
  })

  test('a malformed or unknown metric reference is refused', () => {
    expect(check({ text: 'Vale {{ m:sdk-commits }}.' })).toEqual({
      kind: 'refused',
      reason: 'malformed-reference',
    })
    expect(check({ text: 'Vale {{m:non-esiste}}.' })).toEqual({
      kind: 'refused',
      reason: 'unknown-metric',
    })
  })

  test('a metric reference the source did not hold is refused: the assistant adds no numbers', () => {
    expect(check({ text: 'Vale {{m:sdk-commits}}.' })).toEqual({
      kind: 'refused',
      reason: 'invented-number',
    })
  })

  test('a metric reference the source held is kept', () => {
    expect(
      check({
        source: 'Vale {{m:sdk-commits}}.',
        text: 'It is worth {{m:sdk-commits}}.',
      }).kind,
    ).toBe('passed')
  })

  test('a year the source did not hold is refused, one it held is kept', () => {
    expect(check({ text: 'Nato nel 2019.' })).toEqual({
      kind: 'refused',
      reason: 'invented-number',
    })
    expect(
      check({ source: 'Nato nel 2019.', text: 'Born in 2019.' }).kind,
    ).toBe('passed')
  })

  test('alt text holds no digit at all: it describes, it does not quote figures', () => {
    expect(
      check({ mode: 'alt-text', source: '', text: 'Un grafico con 3 barre.' }),
    ).toEqual({ kind: 'refused', reason: 'free-numeral' })
  })

  test('a text over the mode length is refused', () => {
    expect(
      check({ mode: 'seo-title', source: '', text: 'a'.repeat(61) }),
    ).toEqual({ kind: 'refused', reason: 'too-long' })
    expect(
      check({ mode: 'seo-title', source: '', text: 'a'.repeat(60) }).kind,
    ).toBe('passed')
  })

  test('a text still being written is judged without its unfinished tail', () => {
    expect(check({ text: 'Nato nel 20', isPartial: true }).kind).toBe('passed')
    expect(check({ text: 'Vale {{m:sdk-co', isPartial: true }).kind).toBe(
      'passed',
    )
    expect(check({ text: '', isPartial: true }).kind).toBe('passed')
  })

  test('a text still being written is refused as soon as it holds a reserved term', () => {
    expect(
      check({
        text: 'Parla di segreto e poi',
        isPartial: true,
        hasReservedTerm: (text) => text.includes('segreto'),
      }),
    ).toEqual({ kind: 'refused', reason: 'reserved-term' })
  })

  test('a figure that is complete while the text is still being written is refused', () => {
    expect(check({ text: 'Lo usano 4 app e', isPartial: true })).toEqual({
      kind: 'refused',
      reason: 'free-numeral',
    })
  })
})
