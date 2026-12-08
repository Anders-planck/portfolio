// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { SITE_SETTINGS_FIELDS } from '../../entities/site-settings/site-settings.fixture'
import { MenuEditor, toMenuMoved } from './menu-editor'

afterEach(cleanup)

const MENU = SITE_SETTINGS_FIELDS.menu

function renderMenu(isCvButtonVisible = true) {
  const onMenuChange = vi.fn()
  const onCvButtonChange = vi.fn()
  render(
    <MenuEditor
      menu={MENU}
      isCvButtonVisible={isCvButtonVisible}
      onMenuChange={onMenuChange}
      onCvButtonChange={onCvButtonChange}
    />,
  )
  return { onMenuChange, onCvButtonChange }
}

const isDisabled = (name: string) =>
  screen.getByRole('button', { name }).getAttribute('aria-disabled') === 'true'

test('moving an item swaps it with its neighbour', () => {
  expect(toMenuMoved(MENU, 0, 1).map((item) => item.section)).toEqual([
    'notes',
    'projects',
    'careerPath',
  ])
})

test('moving past either end leaves the menu as it is', () => {
  expect(toMenuMoved(MENU, 0, -1)).toEqual(MENU)
})

test('the menu lists its items in order', () => {
  renderMenu()

  expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(
    'Menu principale',
  )
  expect(screen.getByRole('button', { name: 'Sposta Note su' })).toBeDefined()
})

test('moving an item down hands over the swapped order', () => {
  const { onMenuChange } = renderMenu()

  fireEvent.click(screen.getByRole('button', { name: 'Sposta Lavori giù' }))

  expect(onMenuChange).toHaveBeenCalledWith([MENU[1], MENU[0], MENU[2]])
})

test('moving an item up hands over the swapped order', () => {
  const { onMenuChange } = renderMenu()

  fireEvent.click(screen.getByRole('button', { name: 'Sposta Percorso su' }))

  expect(onMenuChange).toHaveBeenCalledWith([MENU[0], MENU[2], MENU[1]])
})

test('the first item cannot move up and the last cannot move down', () => {
  renderMenu()

  expect(isDisabled('Sposta Lavori su')).toBe(true)
  expect(isDisabled('Sposta Percorso giù')).toBe(true)
})

test('hiding an item keeps the rest of the menu', () => {
  const { onMenuChange } = renderMenu()

  fireEvent.click(
    screen.getByRole('switch', { name: 'Lavori visibile nel menu' }),
  )

  expect(onMenuChange).toHaveBeenCalledWith([
    { section: 'projects', isVisible: false },
    MENU[1],
    MENU[2],
  ])
})

test('the CV button switch reports the new state', () => {
  const { onCvButtonChange } = renderMenu(true)

  fireEvent.click(screen.getByRole('switch', { name: 'Bottone CV a destra' }))

  // The switch also passes its event along: only the value counts.
  expect(onCvButtonChange.mock.calls[0]?.[0]).toBe(false)
})
