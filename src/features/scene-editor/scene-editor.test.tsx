// @vitest-environment happy-dom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { HOME_EDITOR_LIMITS } from '../../entities/home/home.fixture'
import { runWithoutWebAnimations } from '../../shared/happy-dom/run-without-web-animations.fixture'
import { SceneEditor } from './scene-editor'
import {
  CHAPTERS,
  PROJECTS,
  SCENE_CONTENT,
  SCENE_FIELDS,
} from './scene-editor.fixture'

afterEach(cleanup)
runWithoutWebAnimations()

function renderEditor() {
  const onEdit = vi.fn()
  render(
    <SceneEditor
      initialFields={SCENE_FIELDS}
      initialContent={SCENE_CONTENT}
      projects={PROJECTS}
      chapters={CHAPTERS}
      limits={HOME_EDITOR_LIMITS.scene}
      onEdit={onEdit}
    />,
  )
  return onEdit
}

test('a face label edit hands on the labels of all four faces in the locale', () => {
  const onEdit = renderEditor()

  fireEvent.change(
    within(screen.getByRole('region', { name: 'Faccia 03' })).getByLabelText(
      'Etichetta (disciplina)',
    ),
    { target: { value: 'Mobile nativo' } },
  )

  expect(onEdit).toHaveBeenLastCalledWith({
    content: {
      faces: [
        { faceKey: 'frontend', label: 'Frontend' },
        { faceKey: 'backend', label: 'Backend' },
        { faceKey: 'mobile', label: 'Mobile nativo' },
        { faceKey: 'ai', label: '' },
      ],
    },
  })
})

test('a face shows the colour of its project, which is set on the project', () => {
  renderEditor()

  expect(
    within(screen.getByRole('region', { name: 'Faccia 02' })).getByText(
      'Colore dal progetto: blue',
    ),
  ).toBeDefined()
})

test('every chapter of the page gets a motion row, still until set', () => {
  const onEdit = renderEditor()

  fireEvent.change(screen.getByLabelText('Rotazione · Discipline (°)'), {
    target: { value: '85' },
  })
  fireEvent.blur(screen.getByLabelText('Rotazione · Discipline (°)'))

  expect(onEdit).toHaveBeenLastCalledWith({
    fields: {
      chapterMotion: [
        { chapterKey: 'hero', turnDeg: 120, scale: 1 },
        { chapterKey: 'discipline', turnDeg: 85, scale: 1 },
      ],
    },
  })
})
