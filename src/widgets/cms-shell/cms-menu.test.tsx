// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { setNetwork } from '../../shared/happy-dom/set-network.fixture'
import { CmsMenu } from './cms-menu'

vi.mock('@tanstack/react-router', () => ({
  useLocation: () => ({ pathname: '/cms' }),
}))
vi.mock('@convex-dev/auth/react', () => ({
  useAuthActions: () => ({ signOut: vi.fn() }),
}))

afterEach(cleanup)

const COUNTS = { projectCount: 10, noteCount: 5, pendingCount: 4 }

test('the menu counts the documents and names who is signed in', () => {
  render(<CmsMenu counts={COUNTS} ownerName="Anders-planck" />)

  expect(screen.getByRole('link', { name: /^Progetti/ }).textContent).toBe(
    'Progetti10',
  )
  expect(screen.getByRole('link', { name: /^Pubblica/ }).textContent).toBe(
    'Pubblica4',
  )
  expect(screen.getByText('Anders-planck')).toBeDefined()
})

test('the brand closes the menu page it is on', () => {
  const onNavigate = vi.fn()
  render(<CmsMenu counts={COUNTS} ownerName="A" onNavigate={onNavigate} />)

  fireEvent.click(screen.getByRole('link', { name: /anders\/planck/ }))

  expect(onNavigate).toHaveBeenCalled()
})

test('without the network «Esci» is off, and the menu says why under it', () => {
  render(<CmsMenu counts={COUNTS} ownerName="A" />)

  setNetwork(false)

  const signOut = screen.getByRole('button', { name: 'Esci' })
  expect(
    signOut.hasAttribute('disabled') ||
      signOut.getAttribute('aria-disabled') === 'true',
  ).toBe(true)
  expect(screen.getByText('Senza rete non si esce.')).toBeDefined()
  setNetwork(true)
})
