// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { createAppearance } from '../../entities/appearance/appearance.fixture'
import { APPEARANCE_LIMITS } from '../../entities/appearance/appearance-limits.fixture'
import { CursorCard } from './cursor-card'

afterEach(cleanup)

const MOTION = createAppearance().motion

test('the cursor card switches the cursor off and hands the change on', () => {
  const edit = vi.fn()
  render(<CursorCard motion={MOTION} limits={APPEARANCE_LIMITS} edit={edit} />)

  fireEvent.click(
    screen.getByRole('switch', { name: 'Cursore personalizzato su desktop' }),
  )

  expect(edit).toHaveBeenCalledWith({
    cursor: { ...MOTION.cursor, isEnabled: false },
  })
})

test('the card holds the labels table and only the inertia slider', () => {
  render(
    <CursorCard motion={MOTION} limits={APPEARANCE_LIMITS} edit={vi.fn()} />,
  )

  expect(screen.getAllByRole('textbox')).toHaveLength(3)
  expect(screen.getAllByRole('slider')).toHaveLength(1)
})
