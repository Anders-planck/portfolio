// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { PROJECT_ROWS } from '../../entities/project/project.fixture'
import type { ProjectRow } from '../../entities/project/project-draft'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { PublishProjectsButton } from './publish-projects-button'

const publish = vi.hoisted(() => vi.fn())
vi.mock('convex/react', () => ({ useMutation: () => publish }))

beforeEach(() => {
  publish.mockReset()
})
afterEach(cleanup)

const CLEAN_ROWS = PROJECT_ROWS.map((row) => ({ ...row, blockCount: 0 }))

test('it publishes the projects not live, each at the revision the list shows', async () => {
  publish.mockResolvedValue({ status: 'published' })
  renderAtPath(<PublishProjectsButton rows={CLEAN_ROWS} />, '/cms/progetti')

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

test('a blocked draft does not hold back the others, and is listed with its problem', async () => {
  publish.mockResolvedValue({ status: 'published' })
  const rotto: ProjectRow = {
    key: 'rotto',
    title: 'Rotto',
    order: 3,
    kind: 'work',
    stage: 'production',
    visibility: 'public',
    isHidden: false,
    locales: ['it'],
    publication: 'draft',
    revision: 9,
    blockCount: 2,
    warnCount: 0,
  }
  const rows = [...CLEAN_ROWS, rotto]
  renderAtPath(<PublishProjectsButton rows={rows} />, '/cms/progetti')

  expect(
    await screen.findByRole('link', { name: 'Rotto · 2 da correggere' }),
  ).toBeDefined()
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
})
