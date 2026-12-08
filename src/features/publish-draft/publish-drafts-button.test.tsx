// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { PublishDraftsButton } from './publish-drafts-button'

const publish = vi.hoisted(() => vi.fn())
vi.mock('convex/react', () => ({ useMutation: () => publish }))

const PAIR = [
  { collection: 'milestone', key: 'madisoft', revision: 4 },
  { collection: 'milestone', key: 'unife', revision: 6 },
] as const

beforeEach(() => {
  publish.mockReset()
  publish.mockResolvedValue({
    status: 'published',
    releaseId: 'release-1',
    findings: [],
  })
})
afterEach(cleanup)

test('publishes both documents together and says so', async () => {
  render(<PublishDraftsButton documents={PAIR} label="Pubblica le due tappe" />)

  fireEvent.click(screen.getByRole('button', { name: 'Pubblica le due tappe' }))

  expect(
    await screen.findByText('Pubblicato: il sito mostra la bozza.'),
  ).toBeDefined()
  expect(publish).toHaveBeenCalledTimes(1)
})
