// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { ChapterLabelInput } from './chapter-label-input'

afterEach(cleanup)

test('within the limit the label says its count, inside the hint it is given', () => {
  render(
    <ChapterLabelInput
      label="Nome nell’indice"
      value="Lavori"
      maxLength={24}
      toHint={(count) => `Vuoto: l’occhiello · ${count}`}
      onChange={vi.fn()}
    />,
  )

  const field = screen.getByLabelText('Nome nell’indice')
  expect(field.getAttribute('aria-invalid')).not.toBe('true')
  expect(screen.getByText('Vuoto: l’occhiello · 6 di 24 caratteri').id).toBe(
    field.getAttribute('aria-describedby'),
  )
})

test('past the limit the label is marked, says how much to cut and still takes typing', () => {
  const onChange = vi.fn()
  render(
    <ChapterLabelInput
      label="Occhiello"
      value="Lavori scelti, dal 2019 a oggi"
      maxLength={24}
      onChange={onChange}
    />,
  )
  const field = screen.getByLabelText('Occhiello')

  fireEvent.change(field, {
    target: { value: 'Lavori scelti, dal 2019 a ogg' },
  })

  expect(field.getAttribute('aria-invalid')).toBe('true')
  expect(screen.getByText('30 di 24 caratteri: accorcia di 6.')).toBeDefined()
  expect(onChange.mock.lastCall?.[0]).toBe('Lavori scelti, dal 2019 a ogg')
})
