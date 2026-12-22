import { expect, test } from 'vitest'

import { SITE_SETTINGS_FIELDS } from '../../entities/site-settings/site-settings.fixture'
import { toMenuMovedTo } from './to-menu-moved-to'

const MENU = SITE_SETTINGS_FIELDS.menu

test('moving an item to a place keeps the others in order', () => {
  expect(toMenuMovedTo(MENU, 'projects', 2)).toEqual([
    MENU[1],
    MENU[2],
    MENU[0],
  ])
})

test('moving an item that is not in the menu leaves it as it is', () => {
  expect(toMenuMovedTo(MENU, 'altro', 0)).toEqual(MENU)
})
