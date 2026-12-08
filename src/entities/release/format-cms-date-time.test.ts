import { expect, test } from 'vitest'

import { formatCmsDateTime } from './format-cms-date-time'

test('an instant is said in Italian with the day, month, year and time', () => {
  const text = formatCmsDateTime(Date.UTC(2026, 11, 2, 12, 30))

  expect(text).toMatch(/^2 dic 2026,? \d{2}:\d{2}$/)
})
