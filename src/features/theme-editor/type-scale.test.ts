import { expect, test } from 'vitest'

import { typeScale } from './type-scale'

test('base 16 at ratio 1.25 gives the rows of the mockup', () => {
  const rows = typeScale(16, 1.25)
  expect(rows.map((row) => [row.step, row.rem])).toEqual([
    ['5xl', '3.815rem'],
    ['4xl', '3.052rem'],
    ['3xl', '2.441rem'],
    ['xl', '1.563rem'],
    ['lg', '1.25rem'],
    ['base', '1rem'],
    ['sm', '0.8rem'],
  ])
})

test('every row has the role it is used for', () => {
  expect(typeScale(16, 1.25).map((row) => row.role)).toEqual([
    'Titoli dei capitoli',
    'Titoli di sezione',
    'Titoli in pagina',
    'Titoli delle lastre',
    'Sottotitoli',
    'Testo',
    'Etichette',
  ])
})

test('the sizes follow the base: 14 at ratio 1.2 puts base at 0.875rem', () => {
  const base = typeScale(14, 1.2).find((row) => row.step === 'base')
  expect(base?.rem).toBe('0.875rem')
})
