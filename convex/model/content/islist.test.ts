import { describe, expect, test } from 'vitest'

import { isList, LocalesRead } from './localesread'

describe('isList', () => {
  test('a list counts as written only when every entry has all its text', () => {
    expect(isList([])).toBe(false)
    expect(isList(['uno', 'due'])).toBe(true)
    // Editing `limits.1` alone leaves the first entry blank.
    expect(isList(['', 'b-en'])).toBe(false)
    // Editing `stats.2.label` alone leaves two blank stats and a blank value.
    expect(
      isList([
        { label: '', value: '' },
        { label: '', value: '' },
        { label: 'Anni', value: '' },
      ]),
    ).toBe(false)
    expect(isList([{ label: 'Anni', value: '{{m:years}}' }])).toBe(true)
  })

  test('an address kept from the Italian does not decide, the name does', () => {
    expect(isList([{ label: 'Scrivimi', href: '' }])).toBe(true)
    // `ctas.1.label` alone: a link with an address and no name.
    expect(isList([{ label: '', href: '/contatti' }])).toBe(false)
  })

  test('a partly written list falls back to the next locale as a whole', () => {
    const read = new LocalesRead(['en', 'it'])
    const lists = [
      { locale: 'en' as const, limits: ['', 'b-en'] },
      { locale: 'it' as const, limits: ['a', 'b'] },
    ]
    expect(read.pick(lists, (record) => record.limits, isList, [])).toEqual([
      'a',
      'b',
    ])
    expect(read.shown).toBe('it')
  })

  test('bullets and tags are lists of text like limits', () => {
    expect(isList(['', ''])).toBe(false)
    expect(isList(['Ho scritto il test', 'Ho rilasciato'])).toBe(true)
  })
})
