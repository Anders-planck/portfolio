// @vitest-environment happy-dom
import { cleanup, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { PageWaitingPage } from './page-waiting-page'

afterEach(cleanup)

const WAITS = [
  ['/lavori', 'Un attimo, sta arrivando.'],
  ['/en/lavori', 'One moment, it’s on its way.'],
  ['/fr/lavori', 'Un instant, ça arrive.'],
  ['/de/lavori', 'Einen Moment, gleich ist es da.'],
] as const

for (const [path, title] of WAITS) {
  test(`a page that takes long says so at ${path}, as a status`, async () => {
    const { container } = renderAtPath(<PageWaitingPage />, path)
    const status = await screen.findByRole('status')
    expect(status.textContent).toBe(title)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(title)
    expect(
      container.querySelectorAll('[data-ritratto="attesa"]').length,
    ).toBeGreaterThan(0)
  })
}
