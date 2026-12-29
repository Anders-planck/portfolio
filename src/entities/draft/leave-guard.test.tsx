// @vitest-environment happy-dom
import {
  act,
  cleanup,
  fireEvent,
  screen,
  waitFor,
} from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { setNetwork } from '../../shared/happy-dom/set-network.fixture'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { HeldBackText } from './held-back-text.fixture'
import {
  LEAVE_SAVE_WAIT_MS,
  LeaveGuardProvider,
  useGuardedDraft,
  useHeldBackDraft,
  useHeldBackState,
} from './leave-guard'
import { closeTab, renderInLeaveGuard } from './leave-guard.fixture'
import { useDraftAutosave } from './use-draft-autosave'

afterEach(() => {
  cleanup()
  setNetwork(true)
  vi.useRealTimers()
})

type SaveEdit = (edit: string) => Promise<{ savedAt: number }>

const keepLast = (_: string | null, next: string) => next

/**
 * An editor on `/cms/editor`, inside the CMS's guard, with one edit typed
 * and not sent yet (none if `isHeldBack`: a text kept for a choice).
 */
async function typeInEditor(saveEdit: SaveEdit, isHeldBack = false) {
  const editor: { queueEdit?: (edit: string) => void } = {}
  function Editor() {
    editor.queueEdit = useDraftAutosave({
      saveEdit,
      mergeEdits: keepLast,
      lastSavedAt: null,
    }).queueEdit
    return null
  }
  const { router } = renderAtPath(
    <LeaveGuardProvider>
      <Editor />
      {isHeldBack && <HeldBackText />}
    </LeaveGuardProvider>,
    '/cms/editor',
  )
  await waitFor(() => {
    expect(editor.queueEdit).toBeDefined()
  })
  if (!isHeldBack) {
    act(() => {
      editor.queueEdit?.('Uscendo')
    })
  }
  const leave = async () => {
    await act(async () => {
      void router.navigate({ to: '/cms' })
      await Promise.resolve()
    })
  }
  return { leave, path: () => router.history.location.pathname }
}

const askToLeave = () =>
  screen.queryByRole('dialog', { name: 'Uscire senza salvare?' })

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

  await leave()
  expect(saveEdit).toHaveBeenCalledWith('Uscendo')
  expect(path()).toBe('/cms/editor')

  await act(async () => {
    answer()
    await Promise.resolve()
  })
  await waitFor(() => {
    expect(path()).toBe('/cms')
  })
  expect(askToLeave()).toBeNull()
})

test('a refused save asks before leaving: «Resta» keeps the editor', async () => {
  const saveEdit = vi.fn<SaveEdit>(() => Promise.reject(new Error('refused')))
  const { leave, path } = await typeInEditor(saveEdit)

  await leave()
  await screen.findByRole('dialog', { name: 'Uscire senza salvare?' })
  expect(
    screen.getByText(
      'L’ultima modifica non è ancora salvata. Se esci adesso, si perde.',
    ),
  ).toBeDefined()
  fireEvent.click(screen.getByRole('button', { name: 'Resta' }))

  await waitFor(() => {
    expect(askToLeave()).toBeNull()
  })
  expect(path()).toBe('/cms/editor')
})

test('«Esci senza salvare» leaves after a refused save', async () => {
  const saveEdit = vi.fn<SaveEdit>(() => Promise.reject(new Error('refused')))
  const { leave, path } = await typeInEditor(saveEdit)
  await leave()

  fireEvent.click(
    await screen.findByRole('button', { name: 'Esci senza salvare' }),
  )

  await waitFor(() => {
    expect(path()).toBe('/cms')
  })
})

test('a text held back for a choice asks before leaving', async () => {
  const { leave, path } = await typeInEditor(
    () => Promise.resolve({ savedAt: 1 }),
    true,
  )

  await leave()

  await screen.findByRole('dialog', { name: 'Uscire senza salvare?' })
  expect(path()).toBe('/cms/editor')
})

test('without the network leaving asks at once, and sends nothing', async () => {
  const saveEdit = vi.fn<SaveEdit>(() => Promise.resolve({ savedAt: 1 }))
  const { leave, path } = await typeInEditor(saveEdit)
  setNetwork(false)

  await leave()

  await screen.findByRole('dialog', { name: 'Uscire senza salvare?' })
  expect(saveEdit).not.toHaveBeenCalled()
  expect(path()).toBe('/cms/editor')
})

test('a server that does not answer is waited for a while, then asked about', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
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
  // From here time moves only when told: a busy worker must not bring the
  // question before the wait is over.
  vi.useFakeTimers()

  await leave()
  await act(async () => {
    await vi.advanceTimersByTimeAsync(LEAVE_SAVE_WAIT_MS - 1)
  })
  expect(askToLeave()).toBeNull()
  await act(async () => {
    await vi.advanceTimersByTimeAsync(1)
  })
  expect(askToLeave()).not.toBeNull()

  // A save that lands now leaves the question where it is.
  await act(async () => {
    answer()
    await vi.advanceTimersByTimeAsync(1)
  })
  expect(askToLeave()).not.toBeNull()
  expect(path()).toBe('/cms/editor')
})

test('a draft another save holds back asks too, though it had nothing to save', async () => {
  let isTyped = true
  let isPaused = false
  let isMounted = false
  // Its save answers with a text paused in the other draft.
  const saveFirst = () => {
    isTyped = false
    isPaused = true
    return Promise.resolve(true)
  }
  function Drafts() {
    useGuardedDraft(saveFirst, () => ({
      isWaiting: isTyped,
      isHeldBack: false,
    }))
    useHeldBackDraft(() => isPaused)
    isMounted = true
    return null
  }
  const { router } = renderAtPath(
    <LeaveGuardProvider>
      <Drafts />
    </LeaveGuardProvider>,
    '/cms/editor',
  )
  await waitFor(() => {
    expect(isMounted).toBe(true)
  })

  await act(async () => {
    void router.navigate({ to: '/cms' })
    await Promise.resolve()
  })

  await screen.findByRole('dialog', { name: 'Uscire senza salvare?' })
  expect(router.history.location.pathname).toBe('/cms/editor')
})

function HeldBackField() {
  const text = useHeldBackState('', (value) => value !== '')
  return (
    <input
      aria-label="Testo"
      value={text.value}
      onChange={(event) => {
        text.set(event.target.value)
      }}
    />
  )
}

async function typeHeldBack(value: string) {
  renderInLeaveGuard(<HeldBackField />, '/cms/editor')
  fireEvent.change(await screen.findByLabelText('Testo'), {
    target: { value },
  })
}

test('held-back state asks before leaving while it holds something', async () => {
  await typeHeldBack('scritto')

  expect(closeTab()).toBe(true)
})

test('held-back state set back to nothing lets the page go', async () => {
  await typeHeldBack('scritto')

  fireEvent.change(screen.getByLabelText('Testo'), { target: { value: '' } })

  expect(closeTab()).toBe(false)
})
