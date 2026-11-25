// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { HOME_EDITOR_LIMITS } from '../../entities/home/home.fixture'
import { PROJECTS, SCENE_FIELDS } from './scene-editor.fixture'
import { SceneFacesEditor } from './scene-faces-editor'

afterEach(cleanup)

test('each of the four faces is a region with its label, year and project', () => {
  render(
    <SceneFacesEditor
      faces={SCENE_FIELDS.faces}
      labels={{ frontend: 'Frontend' }}
      projects={PROJECTS}
      yearLimits={HOME_EDITOR_LIMITS.scene.year}
      onFaceChange={vi.fn()}
      onLabelChange={vi.fn()}
    />,
  )

  expect(
    ['Faccia 01', 'Faccia 02', 'Faccia 03', 'Faccia 04'].map((name) =>
      screen.getByRole('region', { name }),
    ),
  ).toHaveLength(4)
  expect(screen.getAllByLabelText('Anno')).toHaveLength(4)
})

test('a face without a project shows no colour', () => {
  render(
    <SceneFacesEditor
      faces={SCENE_FIELDS.faces.slice(2)}
      labels={{}}
      projects={PROJECTS}
      yearLimits={HOME_EDITOR_LIMITS.scene.year}
      onFaceChange={vi.fn()}
      onLabelChange={vi.fn()}
    />,
  )

  expect(screen.queryByText(/Colore dal progetto/)).toBeNull()
})
