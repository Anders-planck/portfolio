import { expect, test } from 'vitest'

import { toChangedSections } from './changed-sections'

test('a changed field marks the section it is edited in', () => {
  expect([
    ...toChangedSections(['links.repo', 'stats.0.label', 'learned']),
  ]).toEqual(['card', 'stats', 'limits'])
})
