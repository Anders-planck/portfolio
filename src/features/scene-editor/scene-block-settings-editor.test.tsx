// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { HOME_EDITOR_LIMITS } from '../../entities/home/home.fixture'
import { runWithoutWebAnimations } from '../../shared/happy-dom/run-without-web-animations.fixture'
import { SceneBlockSettingsEditor } from './scene-block-settings-editor'
import { SCENE_FIELDS } from './scene-editor.fixture'

afterEach(cleanup)
runWithoutWebAnimations()

function renderSettings() {
  const onChange = vi.fn()
  render(
    <SceneBlockSettingsEditor
      settings={SCENE_FIELDS}
      limits={HOME_EDITOR_LIMITS.scene}
      onChange={onChange}
    />,
  )
  return onChange
}

test('size and tilt are theme steps, picked with a segmented control', () => {
  const onChange = renderSettings()

  fireEvent.click(screen.getByRole('radio', { name: 'Grande' }))
  fireEvent.click(screen.getByRole('radio', { name: '21°' }))

  expect(onChange.mock.calls).toEqual([[{ size: 'large' }], [{ tiltDeg: 21 }]])
})

test('drag and pointer follow can each be turned off', () => {
  const onChange = renderSettings()

  fireEvent.click(
    screen.getByLabelText(
      'Trascina per girare (scatta sempre sulla faccia più vicina)',
    ),
  )
  fireEvent.click(
    screen.getByLabelText(
      'Segue il mouse (mai su touch né con «riduci movimento»)',
    ),
  )

  expect(onChange.mock.calls).toEqual([
    [{ drag: { isEnabled: false, pitchLimitDeg: 20 } }],
    [{ pointerFollow: { ...SCENE_FIELDS.pointerFollow, isEnabled: false } }],
  ])
})
