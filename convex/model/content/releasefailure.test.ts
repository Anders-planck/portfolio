import { expect, test } from 'vitest'

import type { Id } from '../../_generated/dataModel'
import { toReleaseFailure } from './releasefailure'

const PICTURE = 'picture' as Id<'media'>
const COVER = 'cover' as Id<'media'>
const NOTE = { collection: 'note', key: 'uno' } as const

test('a media in the Cestino fails the release for that reason alone', () => {
  expect(
    toReleaseFailure({
      conflicts: [],
      staleMedia: [{ mediaId: PICTURE, isTrashed: true }],
      findings: [],
    }),
  ).toEqual({ kind: 'trash', mediaIds: [PICTURE] })
})

test('newer content wins over the Cestino, documents or files', () => {
  const trashed = { mediaId: PICTURE, isTrashed: true }
  expect(
    toReleaseFailure({
      conflicts: [NOTE],
      staleMedia: [trashed],
      findings: [],
    }),
  ).toEqual({ kind: 'conflict', documents: [NOTE], mediaIds: [PICTURE] })
  expect(
    toReleaseFailure({
      conflicts: [],
      staleMedia: [trashed, { mediaId: COVER, isTrashed: false }],
      findings: [],
    }),
  ).toEqual({ kind: 'conflict', documents: [], mediaIds: [PICTURE, COVER] })
})

test('nothing stale and nothing blocking lets the release go', () => {
  expect(
    toReleaseFailure({ conflicts: [], staleMedia: [], findings: [] }),
  ).toBeNull()
})
