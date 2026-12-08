import { expect, test } from 'vitest'

import { toLines } from './to-lines'

test('words that sit at the same height are one line, in reading order', () => {
  expect(
    toLines([
      { text: 'Software', top: 10 },
      { text: 'Engineer.', top: 58 },
    ]),
  ).toEqual(['Software', 'Engineer.'])
})

test('words on one line are joined with the space between them', () => {
  expect(
    toLines([
      { text: 'Titoli', top: 10 },
      { text: 'di', top: 10.4 },
      { text: 'sezione', top: 10.2 },
      { text: 'qui', top: 40 },
    ]),
  ).toEqual(['Titoli di sezione', 'qui'])
})

test('no words, no lines', () => {
  expect(toLines([])).toEqual([])
})
