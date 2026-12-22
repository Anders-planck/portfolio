// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, expect, test, vi } from 'vitest'

import {
  PROJECT_CONTENT,
  PROJECT_FIELDS,
} from '../../entities/project/project.fixture'
import { ProjectEditor } from './project-editor'

afterEach(cleanup)

// happy-dom rejects the `finished` promise of animations a tab strip cancels.
const animate = Object.getOwnPropertyDescriptor(Element.prototype, 'animate')
beforeAll(() => {
  Object.defineProperty(Element.prototype, 'animate', {
    value: undefined,
    configurable: true,
  })
})
afterAll(() => {
  if (animate !== undefined) {
    Object.defineProperty(Element.prototype, 'animate', animate)
  }
})

function renderEditor() {
  const onEdit = vi.fn()
  render(
    <ProjectEditor
      metricChoices={[]}
      initialFields={PROJECT_FIELDS}
      initialContent={PROJECT_CONTENT}
      onEdit={onEdit}
    />,
  )
  return onEdit
}

test('the six sections are real tabs, in the order of the mockup', () => {
  renderEditor()

  expect(screen.getAllByRole('tab')).toHaveLength(6)
  for (const name of [
    'Scheda',
    'Numeri',
    'Capitoli',
    'AI',
    'Lastra 3D',
    'SEO',
  ]) {
    expect(screen.getByRole('tab', { name })).toBeDefined()
  }
  expect(
    screen.getByRole('tab', { name: 'Scheda' }).getAttribute('aria-selected'),
  ).toBe('true')
})

test('choosing a tab shows its panel and keeps what was typed in another', () => {
  const onEdit = renderEditor()

  fireEvent.change(screen.getByLabelText('Titolo'), {
    target: { value: 'Nuovo titolo' },
  })
  fireEvent.click(screen.getByRole('tab', { name: 'SEO' }))
  expect(screen.getByLabelText('Titolo per i motori di ricerca')).toBeDefined()

  fireEvent.click(screen.getByRole('tab', { name: 'Scheda' }))

  expect(screen.getByLabelText<HTMLInputElement>('Titolo').value).toBe(
    'Nuovo titolo',
  )
  expect(onEdit).toHaveBeenCalledWith({ content: { title: 'Nuovo titolo' } })
})

test('each tab opens a panel named for it', () => {
  renderEditor()

  fireEvent.click(screen.getByRole('tab', { name: 'Lastra 3D' }))

  expect(screen.getByRole('tabpanel', { name: 'Lastra 3D' })).toBeDefined()
})

test('the assistant of a text sits under it and puts its text through the editor', () => {
  const onEdit = vi.fn()
  render(
    <ProjectEditor
      metricChoices={[]}
      initialFields={PROJECT_FIELDS}
      initialContent={PROJECT_CONTENT}
      onEdit={onEdit}
      renderAssistant={({ field, modes, onApply }) => (
        <button
          type="button"
          onClick={() => {
            onApply(`Proposta per ${field}`)
          }}
        >
          {`assistente ${field}: ${modes.join(',')}`}
        </button>
      )}
    />,
  )

  fireEvent.click(
    screen.getByRole('button', {
      name: 'assistente subtitle: rewrite,shorten,clarity,verify-claims',
    }),
  )

  expect(onEdit).toHaveBeenCalledWith({
    content: { subtitle: 'Proposta per subtitle' },
  })
})
