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
  const onPublish = vi.fn(() => Promise.resolve(true))
  const onHeldLabelsChange = vi.fn()
  render(
    <SceneEditor
      initialFields={SCENE_FIELDS}
      initialContent={SCENE_CONTENT}
      projects={PROJECTS}
      // Home's own, as the page hands them in (e2e compares the two).
      siteBlock={{
        sizes: {
          small: { widthRem: 10, heightRem: 16 },
          medium: { widthRem: 12, heightRem: 20 },
          large: { widthRem: 14, heightRem: 24 },
        },
        restYawDeg: 20,
      }}
      chapters={CHAPTERS}
      limits={HOME_EDITOR_LIMITS.scene}
      isPublishable={isPublishable}
      onPublish={onPublish}
      onEdit={onEdit}
      onErrorChange={() => undefined}
      hold={{
        labels: null,
        onLabelsChange: onHeldLabelsChange,
        years: {},
        onYearsChange: vi.fn(),
      }}
    />,
  )
  return { onEdit, onPublish, onHeldLabelsChange }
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

test('a face label has its count under it', () => {
  renderEditor()
  const panel = openRow(/Backend/)

  expect(panel.getByText('7 di 24 caratteri')).toBeDefined()
})

test('a label over the limit stays in the field, marked, and is not handed on', () => {
  const { onEdit, onHeldLabelsChange } = renderEditor()
  const panel = openRow(/Backend/)
  const field = panel.getByLabelText('Etichetta (disciplina)')

  fireEvent.change(field, { target: { value: 'Backend distribuito e cloud' } })

  expect((field as HTMLInputElement).value).toBe('Backend distribuito e cloud')
  expect(field.getAttribute('aria-invalid')).toBe('true')
  expect(panel.getByText('27 di 24 caratteri: accorcia di 3.')).toBeDefined()
  // The draft is shown everywhere, the panel's name too.
  expect(
    panel.getByRole('heading', { name: 'Backend distribuito e cloud' }),
  ).toBeDefined()
  expect(onEdit).not.toHaveBeenCalled()
  expect(onHeldLabelsChange).toHaveBeenLastCalledWith({
    frontend: 'Frontend',
    backend: 'Backend distribuito e cloud',
    mobile: '',
    ai: '',
  })

  fireEvent.change(field, { target: { value: 'Backend e cloud' } })

  expect(field.getAttribute('aria-invalid')).toBeNull()
  expect(panel.getByText('15 di 24 caratteri')).toBeDefined()
  expect(onEdit).toHaveBeenLastCalledWith({
    content: {
      faces: [
        { faceKey: 'frontend', label: 'Frontend' },
        { faceKey: 'backend', label: 'Backend e cloud' },
        { faceKey: 'mobile', label: '' },
        { faceKey: 'ai', label: '' },
      ],
    },
  })
  expect(onHeldLabelsChange).toHaveBeenLastCalledWith(null)
})

test('while one label is over the limit, no label is handed on', () => {
  const { onEdit, onHeldLabelsChange } = renderEditor()
  const backend = openRow(/Backend/)
  fireEvent.change(backend.getByLabelText('Etichetta (disciplina)'), {
    target: { value: 'Backend distribuito e cloud' },
  })
  fireEvent.click(backend.getByRole('button', { name: 'Frontend' }))

  fireEvent.change(
    within(screen.getByRole('complementary')).getByLabelText(
      'Etichetta (disciplina)',
    ),
    { target: { value: 'Web' } },
  )

  expect(onEdit).not.toHaveBeenCalled()
  expect(onHeldLabelsChange).toHaveBeenLastCalledWith({
    frontend: 'Web',
    backend: 'Backend distribuito e cloud',
    mobile: '',
    ai: '',
  })
})

test('a face shows the colour of its project, which is set in Tema', () => {
  renderEditor()
  const panel = openRow(/Backend/)

  // The colour by name too, and why it cannot be chosen here.
  expect(panel.getByText(/^Dal progetto · /)).toBeDefined()
  expect(
    panel.getByText(
      'I colori sono del progetto e del tema: se cambi tema, il blocco lo segue.',
    ),
  ).toBeDefined()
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

test('the measures hand on the step chosen', () => {
  const { onEdit } = renderEditor()
  const panel = openRow(/Misure/)

  fireEvent.click(panel.getByRole('radio', { name: 'Grande' }))
  expect(onEdit).toHaveBeenLastCalledWith({ fields: { size: 'large' } })

  fireEvent.click(
    panel.getByRole('combobox', { name: 'Inclinazione iniziale' }),
  )
  fireEvent.click(screen.getByRole('option', { name: '−28°' }))
  expect(onEdit).toHaveBeenLastCalledWith({ fields: { tiltDeg: 28 } })
})

test('drag and mouse follow can be turned off', () => {
  const { onEdit } = renderEditor()
  const panel = openRow(/Interazione/)

  expect(
    panel.getByText('Solo con un mouse vero, e mai con «riduci movimento»'),
  ).toBeDefined()
  fireEvent.click(panel.getByRole('switch', { name: 'Trascina per girare' }))
  expect(onEdit).toHaveBeenLastCalledWith({
    fields: { drag: { ...SCENE_FIELDS.drag, isEnabled: false } },
  })

  fireEvent.click(panel.getByRole('switch', { name: 'Segue il mouse' }))
  expect(onEdit).toHaveBeenLastCalledWith({
    fields: {
      pointerFollow: { ...SCENE_FIELDS.pointerFollow, isEnabled: false },
    },
  })
})

test('a chapter keeps its place on the stage, arrangement and pacing', () => {
  const { onEdit } = renderEditor()
  const panel = openRow(/Movimento per capitolo/)
  const handsOn = (motion: object) => {
    expect(onEdit).toHaveBeenLastCalledWith({
      fields: {
        chapterMotion: expect.arrayContaining([
          expect.objectContaining(motion),
        ]) as unknown,
      },
    })
  }

  fireEvent.keyDown(panel.getByRole('slider', { name: 'Palco, a destra' }), {
    key: 'ArrowRight',
  })
  handsOn({ stageOffset: { xRem: 0.5, yRem: 0 } })
  const choose = (selector: string, option: string) => {
    fireEvent.click(panel.getByRole('combobox', { name: selector }))
    fireEvent.click(screen.getByRole('option', { name: option }))
  }
  choose('Disposizione', 'Galleria')
  handsOn({ arrangement: 'gallery' })
  choose('Ritmo della rotazione', 'Costante')
  handsOn({ turnEasing: 'linear' })
})

test('the preview draws Home’s own box and perspective, at five sixths', () => {
  renderEditor()
  const drawing = screen.getByRole('img', { name: /Anteprima|blocco/i })

  // Medium: 12 × 20rem, seen from `--perspective-distant`.
  const block = drawing.firstElementChild as HTMLElement
  expect([block.style.width, block.style.height]).toEqual([
    '10rem',
    '16.667rem',
  ])
  expect(drawing.style.perspective).toBe(
    'calc(var(--perspective-distant) * 10 / 12)',
  )
})
