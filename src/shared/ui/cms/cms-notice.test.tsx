// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { CmsNotice } from './cms-notice'

afterEach(cleanup)

test('a failure interrupts, anything else is announced politely', () => {
  render(<CmsNotice tone="err">Non riuscito</CmsNotice>)
  render(<CmsNotice>In attesa</CmsNotice>)

  expect(screen.getByRole('alert').textContent).toBe('Non riuscito')
  expect(screen.getByRole('status').textContent).toBe('In attesa')
})
