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

// happy-dom lays nothing out: the class is what keeps it from being squeezed.
test('a notice never shrinks in a scrolling column', () => {
  render(<CmsNotice>In attesa</CmsNotice>)

  expect(screen.getByRole('status').className).toContain('shrink-0')
})

// happy-dom lays nothing out: the classes are what let the action wrap.
test('a wrapping action goes to a line of its own, at its end', () => {
  render(
    <CmsNotice isActionWrapping action={<button type="button">Scegli</button>}>
      In attesa
    </CmsNotice>,
  )

  expect(screen.getByText('In attesa').parentElement?.className).toContain(
    'basis-60',
  )
  expect(screen.getByRole('button').parentElement?.className).toContain(
    'ml-auto',
  )
})
