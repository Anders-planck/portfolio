// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { SITE_SETTINGS_FIELDS } from '../../entities/site-settings/site-settings.fixture'
import { MenuEditor } from './menu-editor'

afterEach(cleanup)

const MENU = SITE_SETTINGS_FIELDS.menu
const WORDS = {
  projects: 'Lavori',
  notes: 'Note',
  careerPath: 'Percorso',
  cv: 'CV · PDF',
}

function renderMenu() {
  const props = {
    onMenuChange: vi.fn(),
    onLabelChange: vi.fn(),
    onCvButtonChange: vi.fn(),
  }
  render(
    <MenuEditor
      menu={MENU}
      labels={{ projects: '', notes: '', careerPath: '', cv: '' }}
      labelHold={{ held: {}, onHeldChange: vi.fn() }}
      builtIn={WORDS}
      maxLabelLength={40}
      isCvButtonVisible
      isCvMissing={false}
      {...props}
    />,
  )
  return props
}

const rowOf = (item: string) =>
  screen.getByLabelText(`Nome nel menu · ${item}`).closest('li') as Element

test('hiding an item keeps the rest of the menu', () => {
  const { onMenuChange } = renderMenu()

  fireEvent.click(
    screen.getByRole('switch', { name: 'Lavori visibile nel menu' }),
  )

  expect(onMenuChange).toHaveBeenCalledWith([
    { ...MENU[0], isVisible: false },
    MENU[1],
    MENU[2],
  ])
})

test('the CV button switch and word are handed over', () => {
  const { onCvButtonChange, onLabelChange } = renderMenu()

  fireEvent.click(
    screen.getByRole('switch', { name: 'Mostra il bottone a destra' }),
  )
  fireEvent.change(screen.getByLabelText('Bottone a destra'), {
    target: { value: 'Curriculum' },
  })

  expect(onCvButtonChange).toHaveBeenCalledWith(false, expect.anything())
  expect(onLabelChange).toHaveBeenCalledWith('cv', 'Curriculum')
})

test('an item dragged onto another row takes its place', () => {
  const { onMenuChange } = renderMenu()

  fireEvent.dragStart(screen.getByRole('button', { name: /^Sposta Lavori:/ }))
  fireEvent.drop(rowOf('Percorso'))

  expect(onMenuChange).toHaveBeenCalledWith([MENU[1], MENU[2], MENU[0]])
})

test('a drag given up moves nothing at the next drop', () => {
  const { onMenuChange } = renderMenu()
  const handle = screen.getByRole('button', { name: /^Sposta Lavori:/ })

  fireEvent.dragStart(handle)
  fireEvent.dragEnd(handle)
  fireEvent.drop(rowOf('Percorso'))

  expect(onMenuChange).not.toHaveBeenCalled()
})
