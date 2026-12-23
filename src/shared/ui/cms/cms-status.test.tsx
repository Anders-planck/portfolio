// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { CmsStatus } from './cms-status'

afterEach(cleanup)

test('a state is named in words, and the dot adds nothing to hear', () => {
  const { container } = render(<CmsStatus tone="err" label="Bloccato" />)

  expect(screen.getByText('Bloccato')).toBeDefined()
  expect(container.querySelector('[aria-hidden="true"]')).not.toBeNull()
})
