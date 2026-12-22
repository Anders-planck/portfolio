import { describe, expect, test } from 'vitest'

import type { AiMode } from './modes'
import { isModeAllowedAt, toSourceText } from './source'

const FIELD_TARGET = (field: string, locale: 'it' | 'en' = 'it') =>
  ({ kind: 'field', field, locale }) as const
const ALT_TARGET = { kind: 'media-alt', locale: 'it' } as const

describe('where each ask may be made', () => {
  test.each<[AiMode, boolean]>([
    ['rewrite', true],
    ['shorten', true],
    ['verify-claims', true],
    ['clarity', true],
    ['repetitions', true],
    ['translate', false],
    ['alt-text', false],
  ])('%s on an Italian text field: %s', (mode, isAllowed) => {
    expect(isModeAllowedAt(mode, FIELD_TARGET('line'))).toBe(isAllowed)
  })

  test('translate asks for another language than Italian', () => {
    expect(isModeAllowedAt('translate', FIELD_TARGET('line', 'en'))).toBe(true)
  })

  test('alt text belongs to an image and only to an image', () => {
    expect(isModeAllowedAt('alt-text', ALT_TARGET)).toBe(true)
    expect(isModeAllowedAt('rewrite', ALT_TARGET)).toBe(false)
    expect(isModeAllowedAt('translate', ALT_TARGET)).toBe(false)
  })

  test('an SEO mode belongs to its own SEO field', () => {
    expect(isModeAllowedAt('seo-title', FIELD_TARGET('seoTitle'))).toBe(true)
    expect(isModeAllowedAt('seo-title', FIELD_TARGET('seoDescription'))).toBe(
      false,
    )
    expect(
      isModeAllowedAt('seo-description', FIELD_TARGET('seoDescription')),
    ).toBe(true)
  })

  test('a title is proposed for a title field', () => {
    expect(isModeAllowedAt('title', FIELD_TARGET('title'))).toBe(true)
    expect(isModeAllowedAt('title', FIELD_TARGET('line'))).toBe(false)
  })
})

describe('the text the assistant works from', () => {
  const italian = new Map([
    ['title', 'Titolo'],
    ['line', 'Una riga'],
    ['problem', 'Il problema'],
  ])
  const english = new Map([['line', 'A line']])

  test('rewriting works from the text itself', () => {
    expect(
      toSourceText({
        mode: 'rewrite',
        field: 'line',
        locale: 'it',
        texts: italian,
        italianTexts: italian,
      }),
    ).toBe('Una riga')
  })

  test('translating works from the Italian, not from what the locale holds', () => {
    expect(
      toSourceText({
        mode: 'translate',
        field: 'line',
        locale: 'en',
        texts: english,
        italianTexts: italian,
      }),
    ).toBe('Una riga')
  })

  test('an SEO text works from the page copy, a locale falling back to Italian field by field', () => {
    expect(
      toSourceText({
        mode: 'seo-description',
        field: 'seoDescription',
        locale: 'en',
        texts: english,
        italianTexts: italian,
      }),
    ).toBe('Titolo\nA line\nIl problema')
  })

  test('a field with no text gives nothing to work from', () => {
    expect(
      toSourceText({
        mode: 'shorten',
        field: 'subtitle',
        locale: 'it',
        texts: italian,
        italianTexts: italian,
      }),
    ).toBe('')
  })
})

test.each([
  ['seo-title', 'seo.notes.title', true],
  ['seo-description', 'seo.notes.description', true],
  ['seo-description', 'seo.notes.title', false],
  ['seo-title', 'labels.cv', false],
] as const)(
  '%s at the site settings field %s: %s',
  (mode, field, isAllowed) => {
    expect(isModeAllowedAt(mode, { kind: 'field', field, locale: 'it' })).toBe(
      isAllowed,
    )
  },
)
