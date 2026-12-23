// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import { ColorChoice } from './color-choice'

const COLORS = CMS_PROJECT_MESSAGES.colors

afterEach(cleanup)

test('the chosen colour is pressed and another can be picked', () => {
  const onChange = vi.fn()
  render(
    <ColorChoice
      label="Colore"
      value="blue"
      others={[{ value: 'none', label: 'Nessuno' }]}
      onChange={onChange}
    />,
  )

  expect(
    screen
      .getByRole('button', { name: COLORS.blue })
      .getAttribute('aria-pressed'),
  ).toBe('true')
  fireEvent.click(screen.getByRole('button', { name: COLORS.teal }))
  fireEvent.click(screen.getByRole('button', { name: 'Nessuno' }))

  expect(onChange.mock.calls).toEqual([['teal'], ['none']])
})
