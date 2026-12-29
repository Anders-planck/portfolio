// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { CmsButtonNote } from './cms-button-note'

afterEach(cleanup)

test('the note under a button shows the reason it is given', () => {
  render(<CmsButtonNote>Perché è spento.</CmsButtonNote>)

  expect(screen.getByText('Perché è spento.')).toBeDefined()
})
