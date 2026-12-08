// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { createAppearance } from '../../entities/appearance/appearance.fixture'
import { APPEARANCE_LIMITS } from '../../entities/appearance/appearance-limits.fixture'
import { runWithoutWebAnimations } from '../../shared/happy-dom/run-without-web-animations.fixture'
import { MotionEditor } from './motion-editor'

afterEach(cleanup)
runWithoutWebAnimations()

const MOTION = createAppearance().motion

function renderEditor() {
  const onChange = vi.fn()
  render(
    <MotionEditor
      initialMotion={MOTION}
      limits={APPEARANCE_LIMITS}
      onChange={onChange}
    />,
  )
  return onChange
}

function pressKey(slider: string, key: string) {
  fireEvent.keyDown(screen.getByRole('slider', { name: slider }), { key })
}

test('the editor shows its five cards', () => {
  renderEditor()

  const titles = screen
    .getAllByRole('heading', { level: 2 })
    .map((heading) => heading.textContent)
  expect(titles).toEqual([
    'Manopole del tema (Astryx)',
    'Ingressi',
    'Cursore',
    'Magnetico e inclinazione',
    'Accessibilità',
  ])
})

test('the accessibility rules are text: they always apply, so no switch', () => {
  renderEditor()

  expect(screen.getByText('Rispetta «riduci movimento»')).toBeDefined()
  expect(
    screen.getByText('Su touch niente cursore personalizzato'),
  ).toBeDefined()
  expect(screen.getAllByText('Sempre attivo', { exact: false })).toHaveLength(2)
  expect(screen.queryByRole('switch', { name: /riduci movimento/ })).toBeNull()
})

test('the editor opens on the saved values', () => {
  renderEditor()

  expect(screen.getByText('1.0×')).toBeDefined()
  expect(screen.getByText('28px')).toBeDefined()
  expect(screen.getByText('60ms')).toBeDefined()
})

test('choosing a character hands over the motion with it', () => {
  const onChange = renderEditor()

  fireEvent.click(screen.getByRole('radio', { name: 'expressive' }))

  expect(onChange).toHaveBeenCalledWith({ ...MOTION, character: 'expressive' })
})

test('the tempo slider moves one step with the arrow key', () => {
  const onChange = renderEditor()

  pressKey('Tempo', 'ArrowRight')

  expect(onChange).toHaveBeenCalledWith({ ...MOTION, tempo: 1.05 })
})

test('the tempo slider stops at the limit', () => {
  const onChange = renderEditor()

  pressKey('Tempo', 'End')

  expect(onChange).toHaveBeenCalledWith({
    ...MOTION,
    tempo: APPEARANCE_LIMITS.tempo.max,
  })
})

test('the entry distance changes only that value', () => {
  const onChange = renderEditor()

  pressKey('Distanza di ingresso', 'ArrowRight')

  expect(onChange).toHaveBeenCalledWith({ ...MOTION, entryDistancePx: 29 })
})

test('switching the cursor off keeps the rest of the cursor', () => {
  const onChange = renderEditor()

  fireEvent.click(
    screen.getByRole('switch', { name: 'Cursore personalizzato su desktop' }),
  )

  expect(onChange).toHaveBeenCalledWith({
    ...MOTION,
    cursor: { ...MOTION.cursor, isEnabled: false },
  })
})

test('the ring diameter changes only that part of the cursor', () => {
  const onChange = renderEditor()

  pressKey('Diametro: testo e spazio vuoto', 'ArrowRight')

  expect(onChange).toHaveBeenCalledWith({
    ...MOTION,
    cursor: { ...MOTION.cursor, ringDiameterPx: 33 },
  })
})

test('the magnet radius changes only that part of the magnet', () => {
  const onChange = renderEditor()

  pressKey('Raggio magnetico', 'ArrowRight')

  expect(onChange).toHaveBeenCalledWith({
    ...MOTION,
    magnetic: { ...MOTION.magnetic, radiusPx: 205 },
  })
})

test('the card tilt changes only the axis moved', () => {
  const onChange = renderEditor()

  pressKey('Inclinazione schede · Y', 'ArrowRight')

  expect(onChange).toHaveBeenCalledWith({
    ...MOTION,
    cardTilt: { ...MOTION.cardTilt, yawDeg: 9 },
  })
})

test('an entrance switch hands the whole motion on with that one off', () => {
  const onChange = renderEditor()

  fireEvent.click(
    screen.getByRole('switch', { name: 'Barra di lettura nelle note' }),
  )

  expect(onChange).toHaveBeenCalledWith({
    ...MOTION,
    entries: { ...MOTION.entries, readingBar: false },
  })
})

test('a cursor label typed for the notes goes into the motion', () => {
  const onChange = renderEditor()

  fireEvent.change(
    screen.getByRole('textbox', { name: 'Etichetta · Righe delle note' }),
    { target: { value: 'Apri' } },
  )

  expect(onChange).toHaveBeenCalledWith({
    ...MOTION,
    cursorLabels: { ...MOTION.cursorLabels, note: 'Apri' },
  })
})
