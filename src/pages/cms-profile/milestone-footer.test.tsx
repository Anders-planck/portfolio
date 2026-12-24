// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { runWithoutWebAnimations } from '../../shared/happy-dom/run-without-web-animations.fixture'
import { MilestoneFooter } from './milestone-footer'

afterEach(cleanup)
runWithoutWebAnimations()

test('the step is published at the revision the owner sees', () => {
  const publish = vi.fn(() => Promise.resolve())
  render(
    <MilestoneFooter
      swaps={{ name: 'Madisoft', up: undefined, down: undefined }}
      isSaved
      revision={3}
      publish={publish}
      onRemove={vi.fn()}
    />,
  )

  fireEvent.click(screen.getByRole('button', { name: 'Pubblica la tappa' }))

  expect(publish).toHaveBeenCalledWith(3)
})

test('a step with an unsaved edit is neither moved nor published', () => {
  render(
    <MilestoneFooter
      swaps={{ name: 'Madisoft', up: undefined, down: undefined }}
      isSaved={false}
      revision={3}
      publish={() => Promise.resolve()}
      onRemove={vi.fn()}
    />,
  )

  for (const name of ['Pubblica la tappa', 'Scambia faccia']) {
    expect(
      screen.getByRole('button', { name }).getAttribute('aria-disabled'),
      name,
    ).toBe('true')
  }
})

test('Elimina, first in the footer, asks to delete the step', () => {
  const onRemove = vi.fn()
  render(
    <MilestoneFooter
      swaps={{ name: 'Madisoft', up: undefined, down: undefined }}
      isSaved
      revision={3}
      publish={() => Promise.resolve()}
      onRemove={onRemove}
    />,
  )

  const [first] = screen.getAllByRole('button')
  expect(first?.getAttribute('aria-label')).toBe('Elimina la tappa Madisoft')
  fireEvent.click(
    screen.getByRole('button', { name: 'Elimina la tappa Madisoft' }),
  )

  expect(onRemove).toHaveBeenCalled()
})
