// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { DEFAULT_MOTION_KNOBS } from './motion-knobs'
import { MotionSettingsContext } from './motion-provider'
import { useCursorLabel } from './use-cursor-label'

afterEach(cleanup)

function Label() {
  return <p>{useCursorLabel('note', 'Leggi')}</p>
}

function renderWith(note: string) {
  render(
    <MotionSettingsContext
      value={{
        mode: 'animated',
        pointer: 'fine',
        knobs: {
          ...DEFAULT_MOTION_KNOBS,
          cursorLabels: { slab: '', note, block: '' },
        },
      }}
    >
      <Label />
    </MotionSettingsContext>,
  )
}

test('with no word set the site says its own', () => {
  renderWith('')

  expect(screen.getByText('Leggi')).toBeDefined()
})

test('a word set in the CMS replaces the site word', () => {
  renderWith('Apri')

  expect(screen.getByText('Apri')).toBeDefined()
})

test('a word of spaces counts as none', () => {
  renderWith('   ')

  expect(screen.getByText('Leggi')).toBeDefined()
})
