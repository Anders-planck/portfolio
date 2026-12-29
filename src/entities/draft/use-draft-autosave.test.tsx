// @vitest-environment happy-dom
import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { setNetwork } from '../../shared/happy-dom/set-network.fixture'
import { useEntryError } from './entry-errors'
import {
  AUTOSAVE_DELAY_MS,
  isSavedDraftUsable,
  useDraftAutosave,
} from './use-draft-autosave'

const SAVED_AT = 1_700_000_000_000

/** An edit is a list of words; merging appends. */
type WordsEdit = string[]

const saveEdit = vi.fn<(edit: WordsEdit) => Promise<{ savedAt: number }>>()

function mergeWords(pending: WordsEdit | null, next: WordsEdit): WordsEdit {
  return [...(pending ?? []), ...next]
}

beforeEach(() => {
  vi.useFakeTimers()
  saveEdit.mockReset()
  saveEdit.mockResolvedValue({ savedAt: SAVED_AT })
})
afterEach(() => {
  vi.useRealTimers()
})

function renderAutosave() {
  return renderHook(() =>
    useDraftAutosave({ saveEdit, mergeEdits: mergeWords, lastSavedAt: null }),
  )
}

async function waitForAutosave() {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY_MS)
  })
}

test('a draft never saved says so', () => {
  expect(renderAutosave().result.current.saveState).toEqual({
    kind: 'saved',
    savedAt: null,
  })
})

test('edits made together are merged and saved once, after a pause', async () => {
  const { result } = renderAutosave()

  act(() => {
    result.current.queueEdit(['uno'])
    result.current.queueEdit(['due'])
  })
  expect(result.current.saveState).toEqual({ kind: 'unsaved' })
  await waitForAutosave()

  expect(saveEdit).toHaveBeenCalledExactlyOnceWith(['uno', 'due'])
  expect(result.current.saveState).toEqual({ kind: 'saved', savedAt: SAVED_AT })
})

test('a failed save is kept and retried together with the edits after it', async () => {
  saveEdit.mockRejectedValueOnce(new Error('network'))
  const { result } = renderAutosave()

  act(() => {
    result.current.queueEdit(['persa'])
  })
  await waitForAutosave()
  expect(result.current.saveState).toEqual({ kind: 'failed' })

  act(() => {
    result.current.queueEdit(['dopo'])
  })
  await waitForAutosave()

  expect(saveEdit).toHaveBeenLastCalledWith(['persa', 'dopo'])
})

test('retry saves the failed edit at once', async () => {
  saveEdit.mockRejectedValueOnce(new Error('network'))
  const { result } = renderAutosave()
  act(() => {
    result.current.queueEdit(['persa'])
  })
  await waitForAutosave()

  await act(async () => {
    result.current.retry()
    await vi.runAllTimersAsync()
  })

  expect(saveEdit).toHaveBeenCalledTimes(2)
  expect(result.current.saveState.kind).toBe('saved')
})

test('a field in error holds back only itself: the rest is saved', async () => {
  const { result } = renderAutosave()
  const { result: report } = renderHook(() => useEntryError('Email'))

  act(() => {
    report.current('not-an-address')
    result.current.queueEdit(['uno'])
  })
  await waitForAutosave()

  expect(saveEdit).toHaveBeenCalledExactlyOnceWith(['uno'])
  expect(result.current.saveState).toEqual({ kind: 'invalid' })
  act(() => {
    report.current(null)
  })
})

test('what is saved can be used, with or without a field held back', () => {
  expect(isSavedDraftUsable({ kind: 'saved', savedAt: null })).toBe(true)
  expect(isSavedDraftUsable({ kind: 'invalid' })).toBe(true)
  expect(isSavedDraftUsable({ kind: 'unsaved' })).toBe(false)
})

test('without the network the status says so, and what waits is still not usable', async () => {
  const { result } = renderAutosave()
  setNetwork(false)

  act(() => {
    result.current.queueEdit(['uno'])
  })

  expect(result.current.saveState).toEqual({ kind: 'offline', isWaiting: true })
  expect(isSavedDraftUsable(result.current.saveState)).toBe(false)
  setNetwork(true)
  await waitForAutosave()
  expect(result.current.saveState).toEqual({ kind: 'saved', savedAt: SAVED_AT })
})

test('a save refused while offline is sent again when the network returns', async () => {
  saveEdit.mockRejectedValueOnce(new Error('offline'))
  const { result } = renderAutosave()
  setNetwork(false)
  act(() => {
    result.current.queueEdit(['uno'])
  })
  await waitForAutosave()

  setNetwork(true)
  await act(async () => {
    await vi.advanceTimersByTimeAsync(0)
  })

  expect(saveEdit).toHaveBeenLastCalledWith(['uno'])
  expect(saveEdit).toHaveBeenCalledTimes(2)
  expect(result.current.saveState).toEqual({ kind: 'saved', savedAt: SAVED_AT })
})
