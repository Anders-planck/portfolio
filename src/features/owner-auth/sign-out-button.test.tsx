// @vitest-environment happy-dom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { HeldBackText } from '../../entities/draft/held-back-text.fixture'
import { LeaveGuardProvider } from '../../entities/draft/leave-guard'
import { useDraftAutosave } from '../../entities/draft/use-draft-autosave'
import { setNetwork } from '../../shared/happy-dom/set-network.fixture'
import { SignOutButton } from './sign-out-button'

const signOut = vi.hoisted(() => vi.fn())
vi.mock('@convex-dev/auth/react', () => ({
  useAuthActions: () => ({ signOut }),
}))

afterEach(() => {
  cleanup()
  setNetwork(true)
  signOut.mockReset()
})

test('ends the session', async () => {
  signOut.mockResolvedValue(undefined)
  render(<SignOutButton />)

  fireEvent.click(screen.getByRole('button', { name: 'Esci' }))

  await vi.waitFor(() => {
    expect(signOut).toHaveBeenCalledOnce()
  })
})

test('without the network the session is not ended', () => {
  render(<SignOutButton />)

  setNetwork(false)
  fireEvent.click(screen.getByRole('button', { name: 'Esci' }))

  expect(signOut).not.toHaveBeenCalled()
})

type SaveEdit = (edit: string) => Promise<{ savedAt: number }>

const keepLast = (_: string | null, next: string) => next

/**
 * «Esci» beside an editor with one edit typed and not sent yet (none if
 * `isHeldBack`: a text kept for a choice), inside the CMS's guard.
 */
async function typeThenSignOut(saveEdit: SaveEdit, isHeldBack = false) {
  signOut.mockResolvedValue(undefined)
  const editor: { queueEdit?: (edit: string) => void } = {}
  function Editor() {
    editor.queueEdit = useDraftAutosave({
      saveEdit,
      mergeEdits: keepLast,
      lastSavedAt: null,
    }).queueEdit
    return null
  }
  render(
    <LeaveGuardProvider>
      <Editor />
      {isHeldBack && <HeldBackText />}
      <SignOutButton />
    </LeaveGuardProvider>,
  )
  if (!isHeldBack) {
    act(() => {
      editor.queueEdit?.('Prima di uscire')
    })
  }
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Esci' }))
    await Promise.resolve()
  })
}

test('«Esci» saves what is typed first, then ends the session', async () => {
  let answer: () => void = () => undefined
  const saveEdit = vi.fn<SaveEdit>(
    () =>
      new Promise((resolve) => {
        answer = () => {
          resolve({ savedAt: 1 })
        }
      }),
  )
  await typeThenSignOut(saveEdit)
  expect(saveEdit).toHaveBeenCalledWith('Prima di uscire')
  expect(signOut).not.toHaveBeenCalled()

  await act(async () => {
    answer()
    await Promise.resolve()
  })

  await waitFor(() => {
    expect(signOut).toHaveBeenCalledOnce()
  })
})

test('a refused save asks; «Esci senza salvare» ends the session', async () => {
  await typeThenSignOut(() => Promise.reject(new Error('refused')))

  fireEvent.click(
    await screen.findByRole('button', { name: 'Esci senza salvare' }),
  )

  await waitFor(() => {
    expect(signOut).toHaveBeenCalledOnce()
  })
})

test('with a conflict open «Esci» asks; «Resta» keeps the session', async () => {
  await typeThenSignOut(() => Promise.resolve({ savedAt: 1 }), true)

  fireEvent.click(await screen.findByRole('button', { name: 'Resta' }))

  await waitFor(() => {
    expect(
      screen.queryByRole('dialog', { name: 'Uscire senza salvare?' }),
    ).toBeNull()
  })
  expect(signOut).not.toHaveBeenCalled()
})
