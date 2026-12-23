import { expect, test } from 'vitest'

import { toDescriptionBadge } from './to-description-badge'

test.each([
  ['home', 'a'.repeat(132), '132 / 155', 'green'],
  ['home', 'a'.repeat(156), '156 / 155', 'yellow'],
  ['notes', '  ', 'mancante', 'yellow'],
  ['project', '', 'dal sottotitolo', 'blue'],
  ['note', '', 'dal sommario', 'blue'],
  ['project', 'Scritta a mano', '14 / 155', 'green'],
] as const)('%s with %j reads %s', (page, description, label, color) => {
  expect(toDescriptionBadge(page, description, 155)).toEqual({ label, color })
})
