/// <reference types="vite/client" />
import { expect, test } from 'vitest'

import mockup from '../../../docs/redesign/design/Home.dc.html?raw'
import { SEED_PAGE } from './seed'

/**
 * The seeded Italian copy against the mockup's own strings. What differs is
 * listed here: PLAN resolution 12 (numbers come from metrics, ADR 0004, so a
 * free count is not written; "un caso reale" until the note tells two).
 */
const DIFFERENCES: Partial<Record<string, string>> = {
  'Gli strati': 'Quattro strati',
  'Tutti i lavori': 'Tutti i 9 lavori',
  'Leggo il diff prima del merge e cerco questi problemi:':
    'Leggo il diff prima del merge e cerco cinque problemi:',
  'Leggi la nota con un caso reale': 'Leggi la nota con i due casi reali',
}

/** The mockup's strings, without its tags. */
const MOCKUP_TEXT = mockup.replace(/<[^>]+>/g, '\n')
const chapters = SEED_PAGE.localeEdit.content.chapters

/** The mockup's text for a seeded one. */
function toMockupText(text: string): string {
  return Object.entries(DIFFERENCES).reduce(
    (mockupText, [ours, theirs]) => mockupText.replace(ours, theirs ?? ours),
    text,
  )
}

test('every seeded sentence is the mockup’s, save the listed differences', () => {
  const sentences = chapters.flatMap(({ title, body, points, ctas }) => [
    ...title.split('\n'),
    body,
    ...points,
    ...ctas.map(({ label }) => label),
  ])
  const missing = sentences
    .filter((sentence) => sentence !== '')
    .filter((sentence) => !MOCKUP_TEXT.includes(toMockupText(sentence)))
  expect(missing).toEqual([])
})

test('the eyebrows are the mockup’s "0N / Name" lines', () => {
  const written = chapters
    .slice(1)
    .map(({ eyebrow }, index) => `0${String(index + 1)} / ${eyebrow}`)
  expect(
    written.filter(
      (eyebrow) => !MOCKUP_TEXT.includes(eyebrow.replace('’', "'")),
    ),
  ).toEqual([])
})

test('the chapter index reads the mockup’s short names', () => {
  const names = chapters.map((chapter) =>
    'indexLabel' in chapter ? chapter.indexLabel : chapter.eyebrow,
  )
  expect(mockup).toContain(
    `const labels = [${names.map((name) => `'${name}'`).join(', ')}]`,
  )
})
