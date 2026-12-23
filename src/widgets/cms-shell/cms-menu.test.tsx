// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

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
