// @vitest-environment happy-dom
import { act, cleanup, waitFor } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { useDraftAutosave } from './use-draft-autosave'

afterEach(cleanup)

type SaveEdit = (edit: string) => Promise<{ savedAt: number }>

const keepLast = (_: string | null, next: string) => next

/** An editor on `/cms/editor` with one edit typed and not sent yet. */
async function typeInEditor(saveEdit: SaveEdit) {
  const editor: { queueEdit?: (edit: string) => void } = {}
  function Editor() {
    editor.queueEdit = useDraftAutosave({
      saveEdit,
      mergeEdits: keepLast,
      lastSavedAt: null,
    }).queueEdit
    return null
  }
  const { router } = renderAtPath(<Editor />, '/cms/editor')
  await waitFor(() => {
    expect(editor.queueEdit).toBeDefined()
  })
  act(() => {
    editor.queueEdit?.('Uscendo')
  })
  const leave = () => {
    void router.navigate({ to: '/cms' })
  }
  return { leave, path: () => router.history.location.pathname }
}

test('leaving sends what is typed and waits for the server to have it', async () => {
  let answer: () => void = () => undefined
  const saveEdit = vi.fn<SaveEdit>(
    () =>
      new Promise((resolve) => {
        answer = () => {
          resolve({ savedAt: 1 })
        }
      }),
  )
  const { leave, path } = await typeInEditor(saveEdit)

  await act(async () => {
    leave()
    await Promise.resolve()
  })
  expect(saveEdit).toHaveBeenCalledWith('Uscendo')
  expect(path()).toBe('/cms/editor')

  await act(async () => {
    answer()
    await Promise.resolve()
  })
  await waitFor(() => {
    expect(path()).toBe('/cms')
  })
})

test('a refused save keeps the editor once; a second try leaves', async () => {
  const saveEdit = vi.fn<SaveEdit>(() => Promise.reject(new Error('refused')))
  const { leave, path } = await typeInEditor(saveEdit)

  await act(async () => {
    leave()
    await Promise.resolve()
  })
  expect(path()).toBe('/cms/editor')

  await act(async () => {
    leave()
    await Promise.resolve()
  })
  await waitFor(() => {
    expect(path()).toBe('/cms')
  })
})

/** An editor on `/cms/editor` with nothing to send and a text held back. */
async function holdTextBack() {
  const ready = vi.fn()
  function Editor() {
    useDraftAutosave({
      saveEdit: () => Promise.resolve({ savedAt: 1 }),
      mergeEdits: keepLast,
      lastSavedAt: null,
      isHeldBack: () => true,
    })
    ready()
    return null
  }
  const { router } = renderAtPath(<Editor />, '/cms/editor')
  await waitFor(() => {
    expect(ready).toHaveBeenCalled()
  })
  return router
}

test('a text held back for a choice keeps the editor', async () => {
  const router = await holdTextBack()

  await act(async () => {
    void router.navigate({ to: '/cms' })
    await Promise.resolve()
  })

  expect(router.history.location.pathname).toBe('/cms/editor')
})
