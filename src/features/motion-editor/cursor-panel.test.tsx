// @vitest-environment happy-dom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { createAppearance } from '../../entities/appearance/appearance.fixture'
import { APPEARANCE_LIMITS } from '../../entities/appearance/appearance-limits.fixture'
import { CursorPanel } from './cursor-panel'

afterEach(cleanup)

const MOTION = createAppearance().motion
const NO_HOLD = { held: {}, onHeldChange: vi.fn() }

test('the cursor panel switches the cursor off and hands the change on', () => {
  const edit = vi.fn()
  render(
    <CursorPanel
      motion={MOTION}
      limits={APPEARANCE_LIMITS}
      labelHold={NO_HOLD}
      edit={edit}
    />,
  )

  fireEvent.click(
    screen.getByRole('switch', { name: 'Cursore personalizzato su desktop' }),
  )

  expect(edit).toHaveBeenCalledWith({
    cursor: { ...MOTION.cursor, isEnabled: false },
  })
})

test('the panel holds the words, the drawing and only the inertia slider', () => {
  render(
    <CursorPanel
      motion={MOTION}
      limits={APPEARANCE_LIMITS}
      labelHold={NO_HOLD}
      edit={vi.fn()}
    />,
  )

  expect(screen.getAllByRole('textbox')).toHaveLength(3)
  expect(screen.getAllByRole('slider')).toHaveLength(1)
  // The drawing says what the cursor is made of; its word is drawn once, and
  // once unseen in the site's type to size the pill.
  expect(
    within(
      screen.getByRole('img', { name: 'Punto di 6px + anello che lo insegue' }),
    ).getAllByText('Apri'),
  ).toHaveLength(2)
})
