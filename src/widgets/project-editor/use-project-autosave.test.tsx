// @vitest-environment happy-dom
import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { AUTOSAVE_DELAY_MS } from '../../entities/draft/use-draft-autosave'
import { useProjectAutosave } from './use-project-autosave'

const saveDraft = vi.hoisted(() => vi.fn())
vi.mock('convex/react', () => ({ useMutation: () => saveDraft }))

beforeEach(() => {
  vi.useFakeTimers()
  saveDraft.mockReset()
  saveDraft.mockResolvedValue({ savedAt: 1, revision: 2 })
})
afterEach(() => {
  vi.useRealTimers()
})

test('edits of a project are merged and saved to that project and locale', async () => {
  const { result } = renderHook(() => useProjectAutosave('expo', 'en', null))

  act(() => {
    result.current.queueEdit({ content: { title: 'Title' } })
    result.current.queueEdit({ fields: { isHidden: true } })
  })
  await act(async () => {
    await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY_MS)
  })

  expect(saveDraft).toHaveBeenCalledExactlyOnceWith({
    edit: {
      collection: 'project',
      key: 'expo',
      fields: { isHidden: true },
      localeEdit: { locale: 'en', content: { title: 'Title' } },
    },
  })
})
