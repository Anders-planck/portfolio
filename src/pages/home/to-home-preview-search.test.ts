import { expect, test } from 'vitest'

import { toHomePreviewSearch } from './to-home-preview-search'

test('the preview address keeps a token that is a string', () => {
  expect(toHomePreviewSearch({ token: 'signed.token' })).toEqual({
    token: 'signed.token',
  })
})

test('a missing or malformed token is an empty one, which the backend refuses', () => {
  expect(toHomePreviewSearch({})).toEqual({ token: '' })
  expect(toHomePreviewSearch({ token: 42 })).toEqual({ token: '' })
})
