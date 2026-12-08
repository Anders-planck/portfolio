// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { CmsCard } from './cms-card'

afterEach(cleanup)

test('the card titles its controls with a level-2 heading', () => {
  render(
    <CmsCard title="Scala del testo">
      <p>controllo</p>
    </CmsCard>,
  )

  expect(
    screen.getByRole('heading', { level: 2, name: 'Scala del testo' }),
  ).toBeDefined()
})

test('the card shows the controls it is given', () => {
  render(
    <CmsCard title="Font">
      <button type="button">Salva</button>
    </CmsCard>,
  )

  expect(screen.getByRole('button', { name: 'Salva' })).toBeDefined()
})
