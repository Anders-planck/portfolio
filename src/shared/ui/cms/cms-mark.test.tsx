// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { CmsMark } from './cms-mark'

afterEach(cleanup)

test('a few characters sit in the grey square', () => {
  render(<CmsMark mark="Aa" />)

  expect(screen.getByText('Aa')).toBeDefined()
})

test('an element of the screen’s own is shown as it is', () => {
  render(<CmsMark mark={<img alt="Lastra" src="" />} />)

  expect(screen.getByRole('img', { name: 'Lastra' })).toBeDefined()
})
