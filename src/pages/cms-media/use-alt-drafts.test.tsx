// @vitest-environment happy-dom
import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { SCREENSHOT_ENTRY } from '../../entities/media/media.fixture'
import { type SaveAlt, useAltDrafts } from './use-alt-drafts'

vi.mock('../../shared/convex/use-backend-refusal', () => ({
  useBackendRefusal: () => () => false,
}))

afterEach(cleanup)

const SLOT = {
  mediaId: SCREENSHOT_ENTRY.mediaId,
  locale: 'it' as const,
  savedAlt: 'Chat di Bussola',
}

/** Refuses an empty alt, as the backend does. */
const onSaveAlt = vi.fn<SaveAlt>(({ alt }) =>
  Promise.resolve(
    alt === ''
      ? { kind: 'refused', reason: 'empty' }
      : { kind: 'saved', savedAt: 1 },
  ),
)

async function emptyTheAlt() {
  const { result } = renderHook(() => useAltDrafts(onSaveAlt, 300))
  act(() => {
    result.current.edit(SLOT, '')
  })
  await act(async () => {
    result.current.commit(SLOT)
    await Promise.resolve()
  })
  expect(result.current.read(SLOT).saveState).toBe('refused-empty')
  return result
}

test('a refusal does not outlive typing the saved text back', async () => {
  const result = await emptyTheAlt()

  act(() => {
    result.current.edit(SLOT, SLOT.savedAlt)
  })

  expect(result.current.read(SLOT).saveState).toBe('unchanged')
  expect(result.current.hasUnsaved(SLOT.mediaId)).toBe(false)
})

test('marking as reviewed sends the saved alt, not the refused text', async () => {
  const result = await emptyTheAlt()

  await act(() => result.current.markReviewed(SLOT))

  expect(onSaveAlt).toHaveBeenLastCalledWith({
    mediaId: SLOT.mediaId,
    locale: 'it',
    alt: SLOT.savedAlt,
  })
  expect(result.current.read(SLOT)).toMatchObject({
    text: '',
    saveState: 'refused-empty',
  })
})

test('an alt over the limit stays in the field and is not sent', () => {
  onSaveAlt.mockClear()
  const { result } = renderHook(() => useAltDrafts(onSaveAlt, 300))
  const tooLong = 'a'.repeat(301)
  act(() => {
    result.current.edit(SLOT, tooLong)
  })

  act(() => {
    result.current.commit(SLOT)
  })

  expect(onSaveAlt).not.toHaveBeenCalled()
  expect(result.current.read(SLOT)).toMatchObject({
    text: tooLong,
    saveState: 'refused-too-long',
  })
  // The panel says «Non salvato»; the row keeps the alt's state (MediaLimite).
  expect(result.current.hasUnsaved(SLOT.mediaId)).toBe(false)
})
