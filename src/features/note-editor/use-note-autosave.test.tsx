// @vitest-environment happy-dom
import { act, renderHook } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { AUTOSAVE_DELAY_MS } from '../../entities/draft/use-draft-autosave'
import { type PausedNoteText, useNoteAutosave } from './use-note-autosave'

/** The hook with the paused texts held as the note page holds them. */
function renderNoteAutosave(locale: 'it' | 'en' = 'it') {
  return renderHook(() => {
    const [texts, setTexts] = useState<readonly PausedNoteText[]>([])
    return {
      ...useNoteAutosave('note-a', locale, 0, { texts, onChange: setTexts }),
      conflicts: texts,
    }
  })
}

const saveDraft = vi.hoisted(() => vi.fn())
vi.mock('convex/react', () => ({ useMutation: () => saveDraft }))

beforeEach(() => {
  vi.useFakeTimers()
  saveDraft.mockReset()
  saveDraft.mockResolvedValue({ savedAt: 1, revision: 2, conflicts: [] })
})
afterEach(() => {
  vi.useRealTimers()
})

test('edits of a note are merged and saved to that note and locale', async () => {
  const { result } = renderNoteAutosave('en')

  act(() => {
    result.current.queueEdit({ content: { title: 'Title' } })
    result.current.queueEdit({ fields: { topic: 'mobile' } })
  })
  await act(async () => {
    await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY_MS)
  })

  expect(saveDraft).toHaveBeenCalledExactlyOnceWith({
    key: 'note-a',
    fields: { topic: 'mobile' },
    localeEdit: { locale: 'en', content: { title: 'Title' } },
  })
})

const OTHER_TAB = { field: 'summary', text: 'Dell’altra scheda', changedAt: 5 }

async function saveTyped() {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY_MS)
  })
}

test('a summary changed in another tab pauses its saves; the title keeps saving', async () => {
  saveDraft.mockResolvedValueOnce({
    savedAt: 1,
    revision: 2,
    conflicts: [OTHER_TAB],
  })
  const { result } = renderNoteAutosave()

  act(() => {
    result.current.queueEdit({ content: { summary: 'Mia' } }, { summary: '' })
  })
  await saveTyped()
  act(() => {
    result.current.queueEdit({ content: { summary: 'Mia, ancora' } })
    result.current.queueEdit({ content: { title: 'Titolo' } }, { title: '' })
  })
  await saveTyped()

  expect(saveDraft).toHaveBeenNthCalledWith(1, {
    key: 'note-a',
    localeEdit: {
      locale: 'it',
      content: { summary: 'Mia' },
      seen: { summary: '' },
    },
  })
  expect(saveDraft).toHaveBeenNthCalledWith(2, {
    key: 'note-a',
    localeEdit: {
      locale: 'it',
      content: { title: 'Titolo' },
      seen: { title: '' },
    },
  })
  expect(result.current.conflicts).toEqual([
    { ...OTHER_TAB, mine: 'Mia, ancora' },
  ])
  expect(result.current.saveState).toEqual({ kind: 'paused', noun: 'sintesi' })
})

test('the text kept after a conflict is saved over the other tab’s', async () => {
  saveDraft.mockResolvedValueOnce({
    savedAt: 1,
    revision: 2,
    conflicts: [OTHER_TAB],
  })
  const { result } = renderNoteAutosave()
  act(() => {
    result.current.queueEdit({ content: { summary: 'Mia' } }, { summary: '' })
  })
  await saveTyped()

  act(() => {
    result.current.resolveConflict('summary')
    result.current.queueEdit({ content: { summary: 'Mia' } })
  })
  await saveTyped()

  expect(saveDraft).toHaveBeenLastCalledWith({
    key: 'note-a',
    localeEdit: {
      locale: 'it',
      content: { summary: 'Mia' },
      seen: { summary: 'Dell’altra scheda' },
    },
  })
  expect(result.current.conflicts).toEqual([])
  expect(result.current.saveState).toMatchObject({ kind: 'saved' })
})

test('after «Tieni il mio», a new change in the other tab pauses the summary again', async () => {
  saveDraft.mockResolvedValueOnce({
    savedAt: 1,
    revision: 2,
    conflicts: [OTHER_TAB],
  })
  const { result } = renderNoteAutosave()
  act(() => {
    result.current.queueEdit({ content: { summary: 'Mia' } }, { summary: '' })
  })
  await saveTyped()
  act(() => {
    result.current.resolveConflict('summary')
    result.current.queueEdit({ content: { summary: 'Mia' } })
  })
  await saveTyped()
  const later = { ...OTHER_TAB, text: 'Di nuovo dall’altra', changedAt: 9 }
  saveDraft.mockResolvedValueOnce({
    savedAt: 2,
    revision: 3,
    conflicts: [later],
  })

  act(() => {
    result.current.queueEdit({ content: { summary: 'Mia, poi' } })
  })
  await saveTyped()

  expect(saveDraft).toHaveBeenLastCalledWith({
    key: 'note-a',
    localeEdit: {
      locale: 'it',
      content: { summary: 'Mia, poi' },
      seen: { summary: 'Mia' },
    },
  })
  expect(result.current.conflicts).toEqual([{ ...later, mine: 'Mia, poi' }])
  expect(result.current.saveState).toEqual({ kind: 'paused', noun: 'sintesi' })
})
