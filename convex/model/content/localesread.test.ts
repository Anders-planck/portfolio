import { describe, expect, test } from 'vitest'

import { isList, isText, LocalesRead } from './localesread'

const records = [
  { locale: 'en' as const, title: 'Hello', body: '', tags: [] as string[] },
  { locale: 'it' as const, title: 'Ciao', body: 'Corpo', tags: ['uno'] },
]

describe('LocalesRead', () => {
  test('each field comes from the first locale that wrote it', () => {
    const read = new LocalesRead(['en', 'it'])
    expect(read.pick(records, (record) => record.title, isText, '')).toBe(
      'Hello',
    )
    expect(read.pick(records, (record) => record.body, isText, '')).toBe(
      'Corpo',
    )
    expect(read.pick(records, (record) => record.tags, isList, [])).toEqual([
      'uno',
    ])
  })

  test('names the least preferred locale a shown field came from', () => {
    const read = new LocalesRead(['en', 'it'])
    read.pick(records, (record) => record.title, isText, '')
    expect(read.shown).toBe('en')
    read.pick(records, (record) => record.body, isText, '')
    expect(read.shown).toBe('it')
  })

  test('a field no asked locale wrote is empty and names nobody', () => {
    const read = new LocalesRead(['fr'])
    expect(read.pick(records, (record) => record.title, isText, '')).toBe('')
    expect(read.shown).toBeNull()
  })

  test('a blank text counts as not written', () => {
    const read = new LocalesRead(['en', 'it'])
    const blank = [{ locale: 'en' as const, title: '   ' }, ...records]
    expect(read.pick(blank, (record) => record.title, isText, '')).toBe('Ciao')
  })
})
