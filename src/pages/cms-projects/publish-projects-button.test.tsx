// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { PROJECT_ROWS } from '../../entities/project/project.fixture'
import type { ProjectRow } from '../../entities/project/project-draft'
import { PublishOutcomeBanner } from '../../entities/release/publish-outcome-banner'
import { usePublishSelection } from '../../entities/release/use-publish-selection'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import {
  LeftOutProjects,
  PublishProjectsButton,
} from './publish-projects-button'

const publish = vi.hoisted(() => vi.fn())
vi.mock('convex/react', () => ({ useMutation: () => publish }))

beforeEach(() => {
  publish.mockReset()
})
afterEach(cleanup)

/** The button with what the page puts around it. */
function Publishing({ rows }: { rows: readonly ProjectRow[] }) {
  const { publishState, publishSelection } = usePublishSelection()
  return (
    <>
      <PublishProjectsButton rows={rows} publishSelection={publishSelection} />
      <LeftOutProjects rows={rows} />
      <PublishOutcomeBanner publishState={publishState} />
    </>
  )
}

const CLEAN_ROWS = PROJECT_ROWS.map((row) => ({ ...row, blockCount: 0 }))

test('it publishes the projects not live, each at the revision the list shows', async () => {
  publish.mockResolvedValue({ status: 'published' })
  renderAtPath(<Publishing rows={CLEAN_ROWS} />, '/cms/progetti')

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
    <Publishing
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
    colorToken: 'teal',
    startedOn: { year: 2026, month: null },
    endedOn: null,
    proof: [],
    locales: ['it'],
    publication: 'draft',
    revision: 9,
    blockCount: 2,
    warnCount: 0,
  }
  const rows = [...CLEAN_ROWS, rotto]
  renderAtPath(<Publishing rows={rows} />, '/cms/progetti')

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
