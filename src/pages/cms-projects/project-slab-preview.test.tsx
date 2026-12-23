// @vitest-environment happy-dom
import { cleanup, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { PROJECT_ROWS } from '../../entities/project/project.fixture'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { ProjectSlabPreview } from './project-slab-preview'

afterEach(cleanup)

test('it shows the number, year, title and proof of the slab', async () => {
  const [row] = PROJECT_ROWS
  if (row === undefined) {
    throw new Error('No such fixture row')
  }
  renderAtPath(<ProjectSlabPreview row={row} mark="02" />, '/cms/progetti')

  for (const text of ['02', '2025', 'SDK e-receipts', '12.000 download/anno']) {
    expect(await screen.findByText(text)).toBeDefined()
  }
})
