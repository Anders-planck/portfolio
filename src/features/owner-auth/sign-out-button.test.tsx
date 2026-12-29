// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { setNetwork } from '../../shared/happy-dom/set-network.fixture'
import { SignOutButton } from './sign-out-button'

const signOut = vi.hoisted(() => vi.fn())
vi.mock('@convex-dev/auth/react', () => ({
  useAuthActions: () => ({ signOut }),
}))

afterEach(() => {
  cleanup()
  setNetwork(true)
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
