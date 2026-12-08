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

const languageSwitch = (name: string) => screen.getByRole('switch', { name })

function isOn(name: string) {
  const control = languageSwitch(name)
  return control instanceof HTMLInputElement && control.checked
}

test('Italian is the main language and has no switch', () => {
  renderLanguages()

  expect(screen.getByText('IT · principale')).toBeDefined()
  expect(screen.getAllByRole('switch')).toHaveLength(4)
})

test('each optional language shows whether it is on', () => {
  renderLanguages()

  expect(isOn('English attiva')).toBe(true)
  expect(isOn('Français attiva')).toBe(false)
})

test('turning a language on hands over every language with it on', () => {
  const onChange = renderLanguages()

  fireEvent.click(languageSwitch('Français attiva'))

  expect(onChange).toHaveBeenCalledWith({ en: true, fr: true, de: false })
})

test('turning a language off leaves the others as they are', () => {
  const onChange = renderLanguages()

  fireEvent.click(languageSwitch('English attiva'))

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

  fireEvent.click(languageSwitch('Cambiando lingua resta sulla stessa pagina'))

  expect(onKeepsPageChange).toHaveBeenCalledWith(false)
})
