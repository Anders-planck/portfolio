import { expect, test } from 'vitest'

import { typeScale } from './type-scale'

test('base 16 at ratio 1.25 gives the seven sizes in whole px', () => {
  const rows = typeScale(16, 1.25).map(
    ({ step, px }) => `${step} ${String(px)}`,
  )

  expect(rows).toEqual([
    '5xl 61',
    '4xl 49',
    '3xl 39',
    'xl 25',
    'lg 20',
    'base 16',
    'sm 13',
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
