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
