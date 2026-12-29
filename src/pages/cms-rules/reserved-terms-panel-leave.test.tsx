// @vitest-environment happy-dom
import {
  act,
  cleanup,
  fireEvent,
  screen,
  waitFor,
} from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import {
  closeTab,
  renderInLeaveGuard,
} from '../../entities/draft/leave-guard.fixture'
import { SignOutButton } from '../../features/owner-auth/sign-out-button'
import {
  ReservedTermsPanel,
  type ReservedTermsPanelProps,
} from './reserved-terms-panel'

const signOut = vi.hoisted(() => vi.fn())
vi.mock('@convex-dev/auth/react', () => ({
  useAuthActions: () => ({ signOut }),
}))

afterEach(() => {
  cleanup()
  signOut.mockReset()
  vi.restoreAllMocks()
})

// A synthetic term: real reserved terms never appear in the repo.
const TERM = 'Quuxbrand'
const LEAVE = 'Uscire senza salvare?'

/** Regole's terms inside the CMS's guard, beside «Esci», as the shell renders them. */
async function renderPanel() {
  const props: ReservedTermsPanelProps = {
    reservedTermCount: 3,
    onAddTerm: vi.fn(() => Promise.resolve({ kind: 'added' } as const)),
    onRemoveTerm: vi.fn(() => Promise.resolve({ kind: 'removed' } as const)),
  }
  const router = renderInLeaveGuard(
    <>
      <ReservedTermsPanel {...props} />
      <SignOutButton />
    </>,
    '/cms/regole',
  )
  await screen.findByLabelText(/Termine/)
  return { props, router }
}

function typeTerm(term: string) {
  fireEvent.change(screen.getByLabelText(/Termine/), {
    target: { value: term },
  })
}

test('another page asks first for a typed term, and adds nothing', async () => {
  const { props, router } = await renderPanel()
  typeTerm(TERM)

  // Held by the question: it resolves only once the owner answers.
  act(() => {
    void router.navigate({ to: '/cms' })
  })

  expect(await screen.findByRole('dialog', { name: LEAVE })).toBeDefined()
  expect(router.history.location.pathname).toBe('/cms/regole')
  expect(props.onAddTerm).not.toHaveBeenCalled()
})

test('«Esci» asks first for a typed term', async () => {
  await renderPanel()
  typeTerm(TERM)

  fireEvent.click(screen.getByRole('button', { name: 'Esci' }))

  expect(await screen.findByRole('dialog', { name: LEAVE })).toBeDefined()
  expect(signOut).not.toHaveBeenCalled()
})

test('a closing tab is not warned of an empty field', async () => {
  await renderPanel()

  expect(closeTab()).toBe(false)
})

test('a closing tab is warned of a typed term', async () => {
  await renderPanel()
  typeTerm(TERM)

  expect(closeTab()).toBe(true)
})

test('once the term is added there is nothing to warn of', async () => {
  await renderPanel()
  typeTerm(TERM)

  fireEvent.click(screen.getByRole('button', { name: 'Aggiungi' }))

  await waitFor(() => {
    expect(closeTab()).toBe(false)
  })
})

test('a typed term stays out of the address, the storage and the logs', async () => {
  const logged = [
    vi.spyOn(console, 'log'),
    vi.spyOn(console, 'warn'),
    vi.spyOn(console, 'error'),
  ]
  const { router } = await renderPanel()
  typeTerm(TERM)
  act(() => {
    void router.navigate({ to: '/cms' })
  })
  await screen.findByRole('dialog', { name: LEAVE })

  expect(window.location.href).not.toContain(TERM)
  for (const storage of [localStorage, sessionStorage]) {
    expect(storage.length).toBe(0)
  }
  expect(JSON.stringify(logged.map(({ mock }) => mock.calls))).not.toContain(
    TERM,
  )
})
