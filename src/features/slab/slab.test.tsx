// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { Slab } from './slab'

afterEach(cleanup)

test('a slab is a link to its project, named by its copy', () => {
  render(
    <Slab
      href="/lavori/sdk"
      ordinal="02"
      title="SDK e-receipts"
      line="TypeScript per Node e React Native"
      colorToken="blue"
    />,
  )
  const slab = screen.getByRole('link', { name: /SDK e-receipts/ })
  expect(slab.getAttribute('href')).toBe('/lavori/sdk')
  expect(slab.textContent).toContain('TypeScript per Node e React Native')
  expect(slab.className).toContain('bg-blue-subtle')
})
