// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { LanguagesEditor } from './languages-editor'

afterEach(cleanup)

const LOCALES = { en: true, fr: false, de: false }

function renderLanguages() {
  const onChange = vi.fn()
  const onKeepsPageChange = vi.fn()
  render(
    <LanguagesEditor
      locales={LOCALES}
      keepsPage
      onChange={onChange}
      onKeepsPageChange={onKeepsPageChange}
    />,
  )
  return onChange
}

const language = (name: string) =>
  screen.getByRole<HTMLInputElement>('switch', { name })

test('Italian is the main language and cannot be switched off', () => {
  renderLanguages()

  expect(screen.getByText('Principale, sempre attiva')).toBeDefined()
  expect(screen.queryByRole('switch', { name: 'Italiano' })).toBeNull()
})

test('each optional language says whether it is on', () => {
  renderLanguages()

  expect(language('English').checked).toBe(true)
  expect(language('Français').checked).toBe(false)
})

test('turning a language on hands over every language with it on', () => {
  const onChange = renderLanguages()

  fireEvent.click(language('Français'))

  expect(onChange).toHaveBeenCalledWith({ en: true, fr: true, de: false })
})

test('turning a language off leaves the others as they are', () => {
  const onChange = renderLanguages()

  fireEvent.click(language('English'))

  expect(onChange).toHaveBeenCalledWith({ en: false, fr: false, de: false })
})

test('the page-keeping switch hands its new value over', () => {
  const onKeepsPageChange = vi.fn()
  render(
    <LanguagesEditor
      locales={LOCALES}
      keepsPage
      onChange={vi.fn()}
      onKeepsPageChange={onKeepsPageChange}
    />,
  )

  fireEvent.click(
    screen.getByRole('switch', {
      name: 'Cambiando lingua resta sulla stessa pagina',
    }),
  )

  expect(onKeepsPageChange).toHaveBeenCalledWith(false, expect.anything())
})
