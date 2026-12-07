import { describe, expect, test } from 'vitest'

import { toReservedForms, toReservedTermForm } from './normalize'

// Synthetic terms only: a real reserved term never appears in the repo.
function toForm(term: string) {
  const outcome = toReservedTermForm(term)
  if (outcome.kind !== 'form') {
    throw new Error(`"${term}" was refused: ${outcome.reason}`)
  }
  return outcome.form
}

function isFoundIn(term: string, text: string) {
  return toReservedForms(text).has(toForm(term))
}

describe('a reserved term is found in text written differently', () => {
  test.each([
    ['case', 'We built QUUXBRAND together'],
    ['diacritics', 'We built Qüüxbrând together'],
    ['punctuation around it', 'See (quuxbrand), then «quuxbrand».'],
    ['a plural', 'Two quuxbrands shipped'],
    ['a vowel inflection', 'i quuxbrandi italiani'],
    ['fullwidth letters', 'Ｑｕｕｘｂｒａｎｄ'],
    ['Cyrillic look-alikes', 'quuxbrаnd with a Cyrillic а'],
    ['zero-width characters', 'quux​br‍and'],
    ['a soft hyphen', 'quux­brand'],
    ['letters spaced out', 'q u u x b r a n d'],
    ['letters with dots', 'q.u.u.x.b.r.a.n.d'],
  ])('%s', (_case, text) => {
    expect(isFoundIn('Quuxbrand', text)).toBe(true)
  })

  test('a term of two words is found split, hyphenated, joined or in camel case', () => {
    for (const text of [
      'the zorp widget',
      'the zorp-widget',
      'the zorpwidget',
      'the ZorpWidget',
      'zorp_widgets.example',
    ]) {
      expect(isFoundIn('Zorp Widget', text)).toBe(true)
    }
  })

  test('a term inside a slug, an address or a file name is found', () => {
    expect(isFoundIn('quuxbrand', 'note-about-quuxbrand-launch')).toBe(true)
    expect(isFoundIn('quuxbrand', 'https://quuxbrand.example/app')).toBe(true)
    expect(isFoundIn('quuxbrand', 'Quuxbrand_dashboard.png')).toBe(true)
  })
})

describe('a term fused into a longer token is found', () => {
  test.each([
    ['a domain', 'https://www.quuxbrandcloud.example/app'],
    ['a hashtag', 'Shipping today #quuxbrandlove'],
    ['camel case', 'MyQuuxbrandcloudApp'],
    ['digits next to it', 'quuxbrand2024 and v2quuxbrand'],
  ])('%s', (_case, text) => {
    expect(isFoundIn('Quuxbrand', text)).toBe(true)
  })

  test('a short term is never found inside a longer word', () => {
    expect(isFoundIn('zorp', 'a zorpedo and zorps')).toBe(true)
    expect(isFoundIn('zorp', 'azorpedo')).toBe(false)
    expect(isFoundIn('zorp', 'quuxzorpbrand')).toBe(false)
  })

  test('a word is not found inside text that merely resembles part of it', () => {
    expect(isFoundIn('quuxbrand', 'quuxbran and uxbrand')).toBe(false)
  })
})

describe('invisible and look-alike characters do not hide a term', () => {
  test.each([
    ['a Hangul filler', 'quux\u3164brand'],
    ['a halfwidth Hangul filler', 'quux\uFFA0brand'],
    ['a Hangul choseong filler', 'quux\u115Fbrand'],
    ['a Hangul jungseong filler', 'quux\u1160brand'],
    ['a variation selector', 'quux\uFE0Fbrand'],
    ['a combining grapheme joiner', 'quux\u034Fbrand'],
    ['a Khmer inherent vowel', 'quux\u17B4brand'],
    ['a Cyrillic soft sign', 'quuxЬrand'],
    ['a Cyrillic shha', 'ZorpһQ'],
  ])('%s', (_case, text) => {
    expect(
      isFoundIn(text.startsWith('Zorp') ? 'ZorphQ' : 'quuxbrand', text),
    ).toBe(true)
  })

  test('a final sigma reads as the same letter as a medial one', () => {
    expect(isFoundIn('quuxbrando', 'quuxbrandσ')).toBe(true)
    expect(isFoundIn('quuxbrandc', 'quuxbrandς')).toBe(true)
  })
})

describe('the stemmer keeps short words apart', () => {
  test('a term that would stem to three letters keeps its last vowel', () => {
    expect(isFoundIn('quua', 'a quua here')).toBe(true)
    expect(isFoundIn('quua', 'quuo')).toBe(false)
    expect(isFoundIn('quua', 'quue')).toBe(false)
    expect(toForm('quua')).toBe('quua')
  })

  test('longer words still lose their endings', () => {
    expect(toForm('quuxbrando')).toBe(toForm('quuxbrand'))
    expect(isFoundIn('quuxbrand', 'i quuxbrandi')).toBe(true)
  })
})

describe('text without the term is left alone', () => {
  test('a word that only contains the term is not the term', () => {
    expect(isFoundIn('quux', 'a quuxbrand logo')).toBe(false)
  })

  test('the words of a two-word term apart are not the term', () => {
    expect(isFoundIn('zorp widget', 'zorp and a widget')).toBe(false)
  })

  test('a short word is never cut down to another one', () => {
    expect(isFoundIn('abe', 'ab')).toBe(false)
    expect(isFoundIn('abe', 'abes')).toBe(true)
  })
})

describe('what the owner may enter as a term', () => {
  test('two spellings of one term give one form', () => {
    expect(toForm('Zorp-Widget')).toBe(toForm('zorp widgets'))
  })

  test('a term with no letters or digits is refused', () => {
    expect(toReservedTermForm(' -- ')).toEqual({
      kind: 'refused',
      reason: 'empty',
    })
  })

  test('a single character is refused: it would match everywhere', () => {
    expect(toReservedTermForm('x')).toEqual({
      kind: 'refused',
      reason: 'too-short',
    })
  })

  test('a term of more words than text is read in is refused', () => {
    expect(toReservedTermForm('one two three four five')).toEqual({
      kind: 'refused',
      reason: 'too-many-words',
    })
  })
})

describe('a term in a long token', () => {
  test('is found when the token is long but not huge, and past the cap is not searched', () => {
    const filler = 'k'.repeat(100)
    expect(isFoundIn('quuxbrand', `${filler}quuxbrand${filler}`)).toBe(true)
    expect(isFoundIn('quuxbrand', `${'k'.repeat(600)}quuxbrand`)).toBe(false)
  })
})
