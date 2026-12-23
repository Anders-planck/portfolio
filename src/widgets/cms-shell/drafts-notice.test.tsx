// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { DraftsNotice } from './drafts-notice'

afterEach(cleanup)

test('the notice counts the drafts and leads to Pubblica', () => {
  render(<DraftsNotice count={4} />)

  expect(screen.getByRole('status').textContent).toContain(
    '4 modifiche in bozza.',
  )
  expect(
    screen
      .getByRole('link', { name: 'Rivedi e pubblica' })
      .getAttribute('href'),
  ).toBe('/cms/pubblica')
})
