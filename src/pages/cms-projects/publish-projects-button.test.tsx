// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { PROJECT_ROWS } from '../../entities/project/project.fixture'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { PublishProjectsButton } from './publish-projects-button'

const publish = vi.hoisted(() => vi.fn())
vi.mock('convex/react', () => ({ useMutation: () => publish }))

beforeEach(() => {
  publish.mockReset()
})
afterEach(cleanup)

test('it publishes the projects not live, each at the revision the list shows', async () => {
  publish.mockResolvedValue({ status: 'published' })
  renderAtPath(<PublishProjectsButton rows={PROJECT_ROWS} />, '/cms/progetti')

  fireEvent.click(
    await screen.findByRole('button', { name: 'Pubblica le modifiche · 1' }),
  )

  await waitFor(() => {
    expect(publish).toHaveBeenCalledWith(
      expect.objectContaining({
        selection: [{ collection: 'project', key: 'madisoft', revision: 4 }],
      }),
    )
  })
  expect(await screen.findByText(/Pubblicato/)).toBeDefined()
})

test('when everything is live there is nothing to publish', async () => {
  renderAtPath(
    <PublishProjectsButton
      rows={PROJECT_ROWS.map((row) => ({ ...row, publication: 'published' }))}
    />,
    '/cms/progetti',
  )

  expect(await screen.findByText('Niente da pubblicare')).toBeDefined()
  expect(screen.queryByRole('button')).toBeNull()
})
