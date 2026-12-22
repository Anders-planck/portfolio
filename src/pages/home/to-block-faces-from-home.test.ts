import { expect, test } from 'vitest'

import { toBlockFacesFromHome } from './to-block-faces-from-home'

function createFace(key: string) {
  return {
    key,
    label: [{ kind: 'text' as const, text: `Face ${key}` }],
    year: 2025,
    colorToken: 'blue' as const,
    projectKey: null,
    projectTitle: null,
  }
}

test('four faces become the Block faces, the year as the detail', () => {
  expect(
    toBlockFacesFromHome(['a', 'b', 'c', 'd'].map(createFace), 'n/d')?.[0],
  ).toEqual({ key: 'a', label: 'Face a', detail: '2025', colorToken: 'blue' })
})

test('a scene without exactly four faces gives no Block', () => {
  expect(
    toBlockFacesFromHome(['a', 'b', 'c'].map(createFace), 'n/d'),
  ).toBeNull()
  expect(
    toBlockFacesFromHome(['a', 'b', 'c', 'd', 'e'].map(createFace), 'n/d'),
  ).toBeNull()
})
