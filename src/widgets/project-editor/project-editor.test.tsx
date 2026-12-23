// @vitest-environment happy-dom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import { useState } from 'react'
import { afterAll, afterEach, beforeAll, expect, test, vi } from 'vitest'

import {
  PROJECT_CONTENT,
  PROJECT_FIELDS,
} from '../../entities/project/project.fixture'
import { ProjectEditor } from './project-editor'
import type { ProjectTabProps } from './project-tab-props'
import type { ProjectSectionId } from './to-project-sections'

// happy-dom rejects the `finished` promise of the animations a
// SegmentedControl cancels on unmount; without Web Animations it does not
// animate.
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
afterEach(cleanup)

const CHECKS = {
  id: 'checks',
  mark: '!',
  title: 'Controlli',
  step: 'Controlli',
  summary: 'Nessun blocco, nessun avviso',
  description: 'Girano mentre scrivi',
  fields: null,
} as const

function Editor({
  onEdit,
  changed = new Set<string>(),
  renderAssistant,
  content = PROJECT_CONTENT,
}: {
  content?: typeof PROJECT_CONTENT
  onEdit: () => void
  changed?: ReadonlySet<string>
  renderAssistant?: ProjectTabProps['renderAssistant']
}) {
  const [openId, setOpenId] = useState<ProjectSectionId | null>(null)
  return (
    <ProjectEditor
      aiShare={null}
      metricChoices={[]}
      initialFields={PROJECT_FIELDS}
      initialContent={content}
      onEdit={onEdit}
      address={{ projectKey: 'mtls', locale: 'it' }}
      openId={openId}
      onOpenChange={setOpenId}
      changed={changed}
      checks={CHECKS}
      {...(renderAssistant === undefined ? {} : { renderAssistant })}
    />
  )
}

function openSection(name: string) {
  const list = screen.getByRole('list', { name: 'Sezioni del progetto' })
  fireEvent.click(
    within(list).getByRole('button', { name: new RegExp(`^${name}`) }),
  )
  return screen.getByRole('complementary')
}

test('one row per section, in the order of the boards', () => {
  render(<Editor onEdit={vi.fn()} />)

  const list = screen.getByRole('list', { name: 'Sezioni del progetto' })
  expect(
    within(list)
      .getAllByRole('listitem')
      .map((item) => item.textContent),
  ).toEqual(
    [
      'Scheda',
      'Numeri',
      'Problema',
      'Architettura',
      'AI',
      'Limiti e lezioni',
      'Lastra 3D',
      'SEO',
      'Controlli',
    ].map((title) => expect.stringContaining(title) as string),
  )
})

test('what was typed in a section is kept across the others', () => {
  const onEdit = vi.fn()
  render(<Editor onEdit={onEdit} />)

  fireEvent.change(within(openSection('Scheda')).getByLabelText('Titolo'), {
    target: { value: 'Nuovo titolo' },
  })
  openSection('Numeri')
  fireEvent.change(screen.getByLabelText('Etichetta'), {
    target: { value: 'non ancora aggiunto' },
  })
  openSection('SEO')
  openSection('Numeri')

  expect(screen.getByLabelText<HTMLInputElement>('Etichetta').value).toBe(
    'non ancora aggiunto',
  )
  expect(
    within(openSection('Scheda')).getByLabelText<HTMLInputElement>('Titolo')
      .value,
  ).toBe('Nuovo titolo')
  expect(onEdit).toHaveBeenCalledWith({ content: { title: 'Nuovo titolo' } })
})

test('the panel goes to the next and previous section', () => {
  render(<Editor onEdit={vi.fn()} />)

  openSection('Limiti e lezioni')
  fireEvent.click(screen.getByRole('button', { name: 'Lastra' }))

  expect(screen.getByRole('complementary', { name: 'Lastra 3D' })).toBeDefined()
})

test('a section that differs from the site says so', () => {
  render(<Editor onEdit={vi.fn()} changed={new Set(['card'])} />)

  expect(within(openSection('Scheda')).getByText('Modificata')).toBeDefined()
})

test('the assistant of a text sits under it and puts its text through the editor', () => {
  const onEdit = vi.fn()
  render(
    <Editor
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

  openSection('Scheda')
  fireEvent.click(
    screen.getByRole('button', {
      name: 'assistente subtitle: rewrite,shorten,clarity,verify-claims',
    }),
  )

  expect(onEdit).toHaveBeenCalledWith({
    content: { subtitle: 'Proposta per subtitle' },
  })
})

test('a figure whose source was never read shows its name, not its code', () => {
  render(
    <Editor
      onEdit={vi.fn()}
      content={{
        ...PROJECT_CONTENT,
        stats: [{ label: 'Download npm/anno', value: '{{m:sdk-downloads}}' }],
      }}
    />,
  )

  const list = screen.getByRole('list', { name: 'Sezioni del progetto' })
  expect(within(list).getByText('Download npm/anno')).toBeDefined()
  expect(list.textContent).not.toContain('{{')
})
