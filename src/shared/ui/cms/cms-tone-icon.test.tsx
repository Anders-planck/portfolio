// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { CmsToneIcon } from './cms-tone-icon'

afterEach(cleanup)

test('the severity is said to who does not see the colour', () => {
  render(<CmsToneIcon tone="block" />)
  render(<CmsToneIcon tone="warn" />)

  expect(screen.getByText('Blocca la pubblicazione')).toBeDefined()
  expect(screen.getByText('Avviso')).toBeDefined()
})
