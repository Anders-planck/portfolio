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
import { SOURCES_OVERVIEW } from './sources.fixture'
import { SourcesPage, type SourcesPageProps } from './sources-page'

const signOut = vi.hoisted(() => vi.fn())
vi.mock('@convex-dev/auth/react', () => ({
  useAuthActions: () => ({ signOut }),
}))

afterEach(() => {
  cleanup()
  signOut.mockReset()
})

const LEAVE = 'Uscire senza salvare?'

/** Fonti inside the CMS's guard, beside «Esci», as the shell renders it. */
async function renderPage() {
  const props: SourcesPageProps = {
    overview: SOURCES_OVERVIEW,
    onRefreshNow: vi.fn(() => Promise.resolve()),
    onCreateMetric: vi.fn(() => Promise.resolve({ kind: 'created' } as const)),
    onRecordManualCount: vi.fn(() =>
      Promise.resolve({ kind: 'recorded' } as const),
    ),
    onChooseLargeNumberStyle: vi.fn(() => Promise.resolve()),
  }
  const router = renderInLeaveGuard(
    <>
      <SourcesPage {...props} />
      <SignOutButton />
    </>,
    '/cms/fonti',
  )
  await screen.findByRole('heading', { level: 1, name: 'Fonti dei numeri' })
  return { props, router }
}

/** The manual row opened and a count typed in it. */
async function openAndTypeCount() {
  fireEvent.click(screen.getByRole('button', { name: /file di test in LECO/ }))
  const value = await screen.findByRole('spinbutton', {
    name: /Valore contato/,
  })
  fireEvent.change(value, { target: { value: '760' } })
  fireEvent.blur(value)
}

async function typeCountThenClose() {
  await openAndTypeCount()
  fireEvent.click(screen.getByRole('button', { name: 'Chiudi' }))
  await waitFor(() => {
    expect(screen.queryByRole('complementary')).toBeNull()
  })
}

test('another page asks first for a count typed in a closed panel, and records nothing', async () => {
  const { props, router } = await renderPage()
  await typeCountThenClose()

  // Held by the question: it resolves only once the owner answers.
  act(() => {
    void router.navigate({ to: '/cms' })
  })

  expect(await screen.findByRole('dialog', { name: LEAVE })).toBeDefined()
  expect(router.history.location.pathname).toBe('/cms/fonti')
  expect(props.onRecordManualCount).not.toHaveBeenCalled()
})

test('«Esci» asks first for a new source being filled, and creates nothing', async () => {
  const { props } = await renderPage()
  fireEvent.click(screen.getByRole('button', { name: 'Nuova fonte' }))
  fireEvent.change(await screen.findByRole('textbox', { name: /Chiave/ }), {
    target: { value: 'nuovo-pacchetto' },
  })

  fireEvent.click(screen.getByRole('button', { name: 'Esci' }))

  expect(await screen.findByRole('dialog', { name: LEAVE })).toBeDefined()
  expect(signOut).not.toHaveBeenCalled()
  expect(props.onCreateMetric).not.toHaveBeenCalled()
})

test('a closing tab is not warned of an untouched page', async () => {
  await renderPage()

  expect(closeTab()).toBe(false)
})

test('a closing tab is warned of a count typed in a closed panel', async () => {
  await renderPage()
  await typeCountThenClose()

  expect(closeTab()).toBe(true)
})

test('after a recorded count there is nothing to ask', async () => {
  const { router } = await renderPage()
  await openAndTypeCount()
  fireEvent.click(screen.getByRole('button', { name: 'Registra conteggio' }))
  await waitFor(() => {
    expect(screen.queryByRole('complementary')).toBeNull()
  })

  await act(async () => {
    await router.navigate({ to: '/cms' })
  })

  expect(router.history.location.pathname).toBe('/cms')
  expect(screen.queryByRole('dialog', { name: LEAVE })).toBeNull()
})

/** The manual row opened and 760 typed, the focus still in the field. */
async function typeCountInField() {
  fireEvent.click(screen.getByRole('button', { name: /file di test in LECO/ }))
  const value = await screen.findByRole('spinbutton', {
    name: /Valore contato/,
  })
  value.focus()
  fireEvent.change(value, { target: { value: '760' } })
  return value
}

test('a closing tab is warned of a number still in its field', async () => {
  await renderPage()
  await typeCountInField()

  expect(closeTab()).toBe(true)
})

test('another page asks first for a number still in its field', async () => {
  const { router } = await renderPage()
  await typeCountInField()

  act(() => {
    void router.navigate({ to: '/cms' })
  })

  expect(await screen.findByRole('dialog', { name: LEAVE })).toBeDefined()
  expect(router.history.location.pathname).toBe('/cms/fonti')
})

test('«Resta» gives the focus back to the field', async () => {
  const { router } = await renderPage()
  const field = await typeCountInField()
  act(() => {
    void router.navigate({ to: '/cms' })
  })

  fireEvent.click(await screen.findByRole('button', { name: 'Resta' }))

  await waitFor(() => {
    expect(document.activeElement).toBe(field)
  })
})

test('a closing tab is warned of a day still in its field', async () => {
  await renderPage()
  fireEvent.click(screen.getByRole('button', { name: /file di test in LECO/ }))
  const day = await screen.findByLabelText(/Giorno del conteggio/)
  day.focus()
  fireEvent.change(day, { target: { value: '15/01/2026' } })

  expect(closeTab()).toBe(true)
})

test('another page asks first for a rejected number in an open panel', async () => {
  const { router } = await renderPage()
  fireEvent.click(screen.getByRole('button', { name: /file di test in LECO/ }))
  const value = await screen.findByRole('spinbutton', {
    name: /Valore contato/,
  })
  fireEvent.change(value, { target: { value: '12x' } })
  fireEvent.blur(value)

  act(() => {
    void router.navigate({ to: '/cms' })
  })

  expect(await screen.findByRole('dialog', { name: LEAVE })).toBeDefined()
})
