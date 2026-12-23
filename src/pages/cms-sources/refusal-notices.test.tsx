// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { RefusalNotices } from './refusal-notices'

afterEach(cleanup)

test('each reason is its own message', () => {
  render(<RefusalNotices reasons={['Scrivi cosa misura.', 'Manca.']} />)

  expect(screen.getAllByRole('alert').map((one) => one.textContent)).toEqual([
    'Scrivi cosa misura.',
    'Manca.',
  ])
})

test('no reason, no message', () => {
  render(<RefusalNotices reasons={[]} />)

  expect(screen.queryByRole('alert')).toBeNull()
})
