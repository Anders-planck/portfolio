// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { SITE_SETTINGS_FIELDS } from '../../entities/site-settings/site-settings.fixture'
import { MenuEditor, toMenuMovedTo } from './menu-editor'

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

test('moving an item to a place keeps the others in order', () => {
  expect(
    toMenuMovedTo(MENU, 'projects', 1).map((item) => item.section),
  ).toEqual(['notes', 'projects', 'careerPath'])
  expect(
    toMenuMovedTo(MENU, 'careerPath', 0).map((item) => item.section),
  ).toEqual(['careerPath', 'projects', 'notes'])
})

test('moving an item that is not in the menu leaves it as it is', () => {
  expect(toMenuMovedTo(MENU, 'nowhere', 0)).toEqual(MENU)
})

test('the menu lists its items in order, each with a handle to reorder it', () => {
  renderMenu()

  expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(
    'Menu principale',
  )
  expect(screen.getAllByRole('listitem')).toHaveLength(3)
  expect(screen.getAllByRole('button', { name: /^Reorder / })).toHaveLength(3)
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

test('a handle opens reorder mode and the arrow keys move the item', () => {
  const { onMenuChange } = renderMenu()
  const handle = screen.getByRole('button', { name: 'Reorder Lavori' })

  fireEvent.click(handle)
  fireEvent.keyDown(handle, { key: 'ArrowDown' })

  expect(onMenuChange).toHaveBeenCalledWith([MENU[1], MENU[0], MENU[2]])
})
