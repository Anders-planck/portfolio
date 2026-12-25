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

function renderEditor({ isPublishable = true, onPublish = vi.fn() } = {}) {
  const onChange = vi.fn()
  render(
    <MotionEditor
      initialMotion={MOTION}
      limits={APPEARANCE_LIMITS}
      labelHold={{ held: {}, onHeldChange: vi.fn() }}
      isPublishable={isPublishable}
      onPublish={onPublish}
      onChange={onChange}
    />,
  )
  return onChange
}

function openRow(name: string) {
  fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${name}`) }))
}

function pressKey(slider: string, key: string) {
  fireEvent.keyDown(screen.getByRole('slider', { name: slider }), { key })
}

test('the screen is the knobs, their durations and our details as rows', () => {
  renderEditor()

  expect(
    screen
      .getAllByRole('heading', { level: 2 })
      .map((heading) => heading.textContent),
  ).toEqual(['Durate con questo tempo', 'Dettagli nostri'])
  expect(screen.getByText('28 px · cascata 60 ms')).toBeDefined()
  expect(screen.getByText('200 px · 35% · 0° e 6°')).toBeDefined()
  expect(screen.queryByRole('dialog')).toBeNull()
})

test('the accessibility rules are text: they always apply, so no switch', () => {
  renderEditor()
  openRow('Accessibilità')

  expect(screen.getByText('Riduci movimento')).toBeDefined()
  expect(screen.getByText('Touch')).toBeDefined()
  expect(screen.queryByRole('switch')).toBeNull()
})

test('the editor opens on the saved values', () => {
  renderEditor()
  openRow('Ingressi')

  expect(screen.getByText('1,0×')).toBeDefined()
  expect(screen.getByText('28 px')).toBeDefined()
  expect(screen.getByText('60 ms')).toBeDefined()
})

test('the sections go round, and publish closes the round', () => {
  const onPublish = vi.fn()
  renderEditor({ onPublish })
  openRow('Ingressi')

  fireEvent.click(screen.getByRole('button', { name: 'Accessibilità' }))
  fireEvent.click(screen.getByRole('button', { name: 'Pubblica' }))

  expect(onPublish).toHaveBeenCalledOnce()
})

test('the panel does not publish what is not saved yet', () => {
  renderEditor({ isPublishable: false })
  openRow('Accessibilità')

  const publish = screen.getByRole('button', { name: 'Pubblica' })
  expect(publish.getAttribute('aria-disabled')).toBe('true')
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
  openRow('Ingressi')

  pressKey('Distanza di ingresso', 'ArrowRight')

  expect(onChange).toHaveBeenCalledWith({ ...MOTION, entryDistancePx: 29 })
})

test('switching the cursor off keeps the rest of the cursor', () => {
  const onChange = renderEditor()
  openRow('Cursore')

  fireEvent.click(
    screen.getByRole('switch', { name: 'Cursore personalizzato su desktop' }),
  )

  expect(onChange).toHaveBeenCalledWith({
    ...MOTION,
    cursor: { ...MOTION.cursor, isEnabled: false },
  })
})

test('the magnet radius changes only that part of the magnet', () => {
  const onChange = renderEditor()
  openRow('Magnetico')

  pressKey('Raggio magnetico', 'ArrowRight')

  expect(onChange).toHaveBeenCalledWith({
    ...MOTION,
    magnetic: { ...MOTION.magnetic, radiusPx: 201 },
  })
})

test('the strength on text changes only that part of the magnet', () => {
  const onChange = renderEditor()
  openRow('Magnetico')

  pressKey('Forza sul testo', 'ArrowRight')

  expect(onChange).toHaveBeenCalledWith({
    ...MOTION,
    magnetic: { ...MOTION.magnetic, textStrength: 0.13 },
  })
})

test('the card tilt changes only the axis moved', () => {
  const onChange = renderEditor()
  openRow('Magnetico')

  pressKey('Inclinazione · Y', 'ArrowRight')

  expect(onChange).toHaveBeenCalledWith({
    ...MOTION,
    cardTilt: { ...MOTION.cardTilt, yawDeg: 7 },
  })
})

test('an entrance switch hands the whole motion on with that one off', () => {
  const onChange = renderEditor()
  openRow('Ingressi')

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
  openRow('Cursore')

  fireEvent.change(
    screen.getByRole('textbox', { name: 'Scritta su Righe delle note' }),
    { target: { value: 'Guarda' } },
  )

  expect(onChange).toHaveBeenCalledWith({
    ...MOTION,
    cursorLabels: { ...MOTION.cursorLabels, note: 'Guarda' },
  })
})

test('the cursor panel says in words what the drawing shows', () => {
  renderEditor()
  openRow('Cursore')

  expect(screen.getByText('Punto di 6px + anello che lo insegue')).toBeDefined()
})
