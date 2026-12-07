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

test('with details the slab adds kind, year and proof, and a hidden description', () => {
  render(
    <Slab
      href="/lavori/sdk"
      ordinal="02"
      title="SDK e-receipts"
      line="TypeScript per Node"
      colorToken="blue"
      details={{ kindLabel: 'Open source', year: '2025', proof: 'npm' }}
    />,
  )

  const slab = screen.getByRole('link', { name: /SDK e-receipts/ })
  expect(slab.textContent).toContain('Open source')
  expect(slab.textContent).toContain('2025')
  const description = document.getElementById(
    slab.getAttribute('aria-describedby') ?? '',
  )
  expect(description?.textContent).toBe('TypeScript per Node. npm')
})
