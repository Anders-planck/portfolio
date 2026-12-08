import { expect, test } from 'vitest'

import {
  toMonthFromOptionValue,
  toMonthOptions,
  WHOLE_YEAR_VALUE,
} from './to-month-options'

test('the whole year comes first, then the twelve months in the language asked', () => {
  const options = toMonthOptions('Solo l’anno', 'it')

  expect(options).toHaveLength(13)
  expect(options[0]).toEqual({ value: WHOLE_YEAR_VALUE, label: 'Solo l’anno' })
  expect(options[1]).toEqual({ value: '1', label: 'gennaio' })
  expect(options[12]).toEqual({ value: '12', label: 'dicembre' })
})

test('a month value names its month and the whole year names none', () => {
  expect(toMonthFromOptionValue('9')).toBe(9)
  expect(toMonthFromOptionValue(WHOLE_YEAR_VALUE)).toBeNull()
  expect(toMonthFromOptionValue('13')).toBeNull()
  expect(toMonthFromOptionValue('0')).toBeNull()
})
