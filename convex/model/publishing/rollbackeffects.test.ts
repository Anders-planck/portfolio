import { expect, test } from 'vitest'

import { toRollbackEffects } from './rollbackeffects'

const live = (key: string, versionId: string) => ({
  collection: 'project' as const,
  key,
  versionId,
})

test('a document on another version goes back to the one it had', () => {
  expect(toRollbackEffects([live('a', 'v2')], [live('a', 'v1')])).toEqual([
    { collection: 'project', key: 'a', effect: 'restored' },
  ])
})

test('a document first published after the target is unpublished', () => {
  expect(
    toRollbackEffects([live('a', 'v1'), live('b', 'v1')], [live('a', 'v1')]),
  ).toEqual([{ collection: 'project', key: 'b', effect: 'unpublished' }])
})

test('a document live then but not now goes live again', () => {
  expect(toRollbackEffects([], [live('a', 'v1')])).toEqual([
    { collection: 'project', key: 'a', effect: 'republished' },
  ])
})

test('a site already as the target was changes nothing', () => {
  expect(toRollbackEffects([live('a', 'v1')], [live('a', 'v1')])).toEqual([])
})
