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

function renderEditor({ isPublishable = true } = {}) {
  const onEdit = vi.fn()
  const onPublish = vi.fn(() => Promise.resolve())
  render(
    <SceneEditor
      initialFields={SCENE_FIELDS}
      initialContent={SCENE_CONTENT}
      projects={PROJECTS}
      chapters={CHAPTERS}
      limits={HOME_EDITOR_LIMITS.scene}
      isPublishable={isPublishable}
      onPublish={onPublish}
      onEdit={onEdit}
      onErrorChange={() => undefined}
    />,
  )
  return { onEdit, onPublish }
}

const openRow = (name: RegExp) => {
  fireEvent.click(screen.getByRole('button', { name }))
  return within(screen.getByRole('complementary'))
}

test('a face label edit hands on the labels of all four faces in the locale', () => {
  const { onEdit } = renderEditor()
  const panel = openRow(/Faccia 03/)

  fireEvent.change(panel.getByLabelText('Etichetta (disciplina)'), {
    target: { value: 'Mobile nativo' },
  })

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

test('the panel is named by what is typed, and the field keeps the focus', () => {
  const { onEdit } = renderEditor()
  const panel = openRow(/Backend/)
  const field = panel.getByLabelText('Etichetta (disciplina)')
  field.focus()

  fireEvent.change(field, { target: { value: 'Server' } })
  fireEvent.change(field, { target: { value: 'Server e API' } })

  expect(panel.getByRole('heading', { name: 'Server e API' })).toBeDefined()
  expect(document.activeElement).toBe(field)
  expect(onEdit).toHaveBeenLastCalledWith({
    content: {
      faces: [
        { faceKey: 'frontend', label: 'Frontend' },
        { faceKey: 'backend', label: 'Server e API' },
        { faceKey: 'mobile', label: '' },
        { faceKey: 'ai', label: '' },
      ],
    },
  })
})

test('a face shows the colour of its project, which is set in Tema', () => {
  renderEditor()
  const panel = openRow(/Backend/)

  expect(panel.getByText('Dal progetto')).toBeDefined()
  expect(
    panel.getByRole('link', { name: 'Cambia in Tema' }).getAttribute('href'),
  ).toBe('/cms/tema')
})

test('every chapter of the page has a motion, still until set', () => {
  const { onEdit } = renderEditor()
  const panel = openRow(/Movimento per capitolo/)

  fireEvent.keyDown(panel.getByRole('slider', { name: 'Rotazione' }), {
    key: 'ArrowRight',
  })

  expect(onEdit).toHaveBeenLastCalledWith({
    fields: {
      chapterMotion: [
        { chapterKey: 'hero', turnDeg: 120, scale: 1 },
        { chapterKey: 'discipline', turnDeg: 5, scale: 1 },
      ],
    },
  })
})

test('the last panel publishes the scene, once everything is saved', () => {
  const { onPublish } = renderEditor()
  const panel = openRow(/Interazione/)

  fireEvent.click(panel.getByRole('button', { name: 'Pubblica la scena' }))

  expect(onPublish).toHaveBeenCalledOnce()
})

test('the buttons at the foot walk the panels', () => {
  renderEditor()
  const panel = openRow(/Backend/)

  fireEvent.click(panel.getByRole('button', { name: 'Faccia 03' }))

  expect(
    within(screen.getByRole('complementary')).getByRole('heading', {
      name: 'Faccia 03',
    }),
  ).toBeDefined()
})
