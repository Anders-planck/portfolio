import { expect, test } from 'vitest'

import { toProjectKindLabel } from './to-project-kind-label'

test('names the kind, then the organization when there is one', () => {
  expect(toProjectKindLabel('Open source', 'A-Cube')).toBe(
    'Open source · A-Cube',
  )
  expect(toProjectKindLabel('Open source', '')).toBe('Open source')
})
