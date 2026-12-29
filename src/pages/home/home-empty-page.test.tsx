// @vitest-environment happy-dom
import { cleanup, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { HomeEmptyPage } from './home-empty-page'

afterEach(cleanup)

test('an unpublished Home points to the work, the portrait writing by it', async () => {
  const { container } = renderAtPath(
    <HomeEmptyPage title="La home non è ancora pubblicata." />,
    '/',
  )
  expect(
    (await screen.findByRole('link', { name: 'Vai ai lavori' })).getAttribute(
      'href',
    ),
  ).toBe('/lavori')
  expect(
    container.querySelectorAll('[data-ritratto="scrive"]').length,
  ).toBeGreaterThan(0)
})
