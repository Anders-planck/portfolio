// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import type {
  MilestoneContent,
  MilestoneFields,
} from '../../entities/milestone/milestone-draft'
import type { PercorsoEditorLimits } from '../../entities/percorso/percorso-query-options'
import { MilestoneEditor } from './milestone-editor'

afterEach(cleanup)

const FIELDS: MilestoneFields = {
  startedOn: { year: 2023, month: 3 },
  endedOn: null,
  faceNumber: 2,
}
const CONTENT: MilestoneContent = {
  title: 'Sviluppatore · A-Cube',
  faceLabel: 'A-Cube',
  indexLabel: '',
  percorsoTitle: '',
  note: 'Una riga.',
  bullets: ['Primo', 'Secondo'],
  tags: ['TypeScript'],
}
const LIMITS: PercorsoEditorLimits = {
  year: { min: 1990, max: 2099 },
  bullets: 6,
  tags: 8,
  noteLength: 200,
  itemLength: 160,
  maxMilestones: 10,
  maxStats: 6,
}

function renderEditor() {
  const onEdit = vi.fn()
  render(
    <MilestoneEditor
      milestoneKey="madisoft"
      initialFields={FIELDS}
      initialContent={CONTENT}
      limits={LIMITS}
      onEdit={onEdit}
    />,
  )
  return onEdit
}

test('the copy of the step is saved as it is typed, in the locale on screen', () => {
  const onEdit = renderEditor()

  fireEvent.change(screen.getByLabelText('Ruolo e azienda'), {
    target: { value: 'Sviluppatore senior' },
  })

  expect(onEdit).toHaveBeenCalledWith({
    content: { title: 'Sviluppatore senior' },
  })
})

test('bullets are written one per line and handed back as a list', () => {
  const onEdit = renderEditor()

  fireEvent.change(screen.getByLabelText('Cosa ho fatto, uno per riga'), {
    target: { value: 'Primo\nSecondo\nTerzo' },
  })

  expect(onEdit).toHaveBeenLastCalledWith({
    content: { bullets: ['Primo', 'Secondo', 'Terzo'] },
  })
})

test('the period is a shared field: changing it saves both dates', () => {
  const onEdit = renderEditor()

  fireEvent.click(screen.getByRole('switch', { name: 'In corso' }))

  // The step was going on; now it ends where it began.
  expect(onEdit).toHaveBeenLastCalledWith({
    fields: { startedOn: FIELDS.startedOn, endedOn: FIELDS.startedOn },
  })
})

test('a note over its limit is kept on screen, never saved, and says why', () => {
  const onEdit = renderEditor()
  const note = () =>
    screen.getByRole<HTMLInputElement>('textbox', {
      name: 'Una riga sotto il ruolo',
    })

  fireEvent.change(note(), { target: { value: 'a'.repeat(201) } })

  expect(onEdit).not.toHaveBeenCalled()
  expect(note().value).toHaveLength(201)
  expect(note().getAttribute('aria-invalid')).toBe('true')
  expect(
    screen.getByText(/al massimo 200 caratteri.*accorcialo/i),
  ).toBeDefined()

  fireEvent.change(note(), { target: { value: 'a'.repeat(200) } })

  expect(onEdit).toHaveBeenLastCalledWith({
    content: { note: 'a'.repeat(200) },
  })
})

test('the hint of an index name is read with its field', () => {
  renderEditor()

  const ids = screen
    .getByLabelText('Nome nell’indice')
    .getAttribute('aria-describedby')

  expect(document.getElementById(ids ?? '')?.textContent).toBe(
    'Vuoto: quello sulla faccia',
  )
})
