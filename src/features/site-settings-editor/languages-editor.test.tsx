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

const languageToken = (name: string) =>
  screen.getByRole('button', { name: new RegExp(`^${name.toUpperCase()}$`) })

test('Italian is the main language and cannot be switched off', () => {
  renderLanguages()

  expect(screen.getByText('IT · principale')).toBeDefined()
  expect(screen.queryByRole('button', { name: /IT/ })).toBeNull()
})

test('each optional language says whether it is on', () => {
  renderLanguages()

  expect(languageToken('en').getAttribute('aria-pressed')).toBe('true')
  expect(languageToken('fr').getAttribute('aria-pressed')).toBe('false')
})

test('turning a language on hands over every language with it on', () => {
  const onChange = renderLanguages()

  fireEvent.click(languageToken('fr'))

  expect(onChange).toHaveBeenCalledWith({ en: true, fr: true, de: false })
})

test('turning a language off leaves the others as they are', () => {
  const onChange = renderLanguages()

  fireEvent.click(languageToken('en'))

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
