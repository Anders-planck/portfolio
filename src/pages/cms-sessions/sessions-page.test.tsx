// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { setNetwork } from '../../shared/happy-dom/set-network.fixture'
import { type OwnerSession, SessionsPage } from './sessions-page'

afterEach(() => {
  cleanup()
  setNetwork(true)
})

const CURRENT: OwnerSession = {
  sessionId: 's1',
  createdAt: Date.UTC(2026, 11, 2, 9, 0),
  lastRefreshedAt: Date.UTC(2026, 11, 2, 10, 0),
  isCurrent: true,
}
const OTHER: OwnerSession = {
  sessionId: 's2',
  createdAt: Date.UTC(2026, 10, 1, 9, 0),
  lastRefreshedAt: Date.UTC(2026, 10, 1, 10, 0),
  isCurrent: false,
}

function renderPage(hasFailed = false) {
  const onRevoke = vi.fn(() => Promise.resolve())
  const onRevokeAll = vi.fn(() => Promise.resolve())
  render(
    <SessionsPage
      owner={{ name: 'Anders', login: 'anders' }}
      sessions={[CURRENT, OTHER]}
      hasFailed={hasFailed}
      onRevoke={onRevoke}
      onRevokeAll={onRevokeAll}
    />,
  )
  return { onRevoke, onRevokeAll }
}

test('the owner and this browser are named', () => {
  renderPage()

  expect(screen.getByText(/Anders \(@anders\)/)).toBeDefined()
  expect(screen.getByText('Questo browser')).toBeDefined()
})

test('a session can be ended on its own', () => {
  const { onRevoke } = renderPage()

  fireEvent.click(
    screen.getByRole('button', {
      name: /Termina la sessione iniziata il 1 nov/,
    }),
  )

  expect(onRevoke).toHaveBeenCalledWith(OTHER)
})

test("ending this browser's own session asks first, and only the confirmation does it", async () => {
  const { onRevoke } = renderPage()

  fireEvent.click(
    screen.getByRole('button', {
      name: /Termina la sessione iniziata il 2 dic/,
    }),
  )
  expect(onRevoke).not.toHaveBeenCalled()
  // Its click action runs in a transition: the text can be there a moment
  // before the dialog opens and shows its buttons.
  expect(
    await screen.findByRole('dialog', { name: 'Terminare questa sessione?' }),
  ).toBeDefined()

  fireEvent.click(
    screen.getByRole('button', { name: 'Termina questa sessione' }),
  )
  expect(onRevoke).toHaveBeenCalledWith(CURRENT)
})

test('ending every session asks first, and only the confirmation does it', () => {
  const { onRevokeAll } = renderPage()

  fireEvent.click(
    screen.getByRole('button', { name: 'Termina tutte le sessioni' }),
  )
  expect(onRevokeAll).not.toHaveBeenCalled()
  expect(screen.getByText('Terminare tutte le sessioni?')).toBeDefined()

  fireEvent.click(screen.getByRole('button', { name: 'Termina tutte' }))
  expect(onRevokeAll).toHaveBeenCalledTimes(1)
})

test('a session that could not be ended says so', () => {
  renderPage(true)

  expect(screen.getByText('Non riuscito: riprova.')).toBeDefined()
})

test('without the network every session cannot be ended, and it says why', () => {
  const { onRevokeAll } = renderPage()
  fireEvent.click(
    screen.getByRole('button', { name: 'Termina tutte le sessioni' }),
  )

  setNetwork(false)
  fireEvent.click(screen.getByRole('button', { name: 'Termina tutte' }))

  expect(onRevokeAll).not.toHaveBeenCalled()
  expect(
    screen.getByText(
      'Senza rete non si pubblica e non si chiudono gli accessi: riprova quando torna.',
    ),
  ).toBeDefined()
})
