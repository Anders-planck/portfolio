// @vitest-environment happy-dom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import { useState } from 'react'
import { afterEach, expect, test, vi } from 'vitest'

import { HOME_EDITOR_LIMITS } from '../../entities/home/home.fixture'
import type { PageEdit } from '../../entities/page/page-draft'
import type { HeldCopies } from './held-labels'
import { PageEditor } from './page-editor'
import { PAGE_CONTENT, PAGE_FIELDS } from './page-editor.fixture'

afterEach(cleanup)

/** The editor with the page's hold: what it holds back comes back to it. */
function HeldPageEditor({
  initialHeld,
  onHeldChange,
  onEdit,
}: {
  initialHeld: HeldCopies
  onHeldChange: (held: HeldCopies) => void
  onEdit: (edit: PageEdit) => void
}) {
  const [held, setHeld] = useState(initialHeld)
  return (
    <PageEditor
      initialFields={PAGE_FIELDS}
      initialContent={PAGE_CONTENT}
      limits={HOME_EDITOR_LIMITS}
      heroTitle="Software Engineer."
      held={held}
      onHeldChange={(next) => {
        setHeld(next)
        onHeldChange(next)
      }}
      onEdit={onEdit}
    />
  )
}

function renderEditor(held: HeldCopies = {}, onHeldChange = vi.fn()) {
  const onEdit = vi.fn()
  render(
    <HeldPageEditor
      initialHeld={held}
      onHeldChange={onHeldChange}
      onEdit={onEdit}
    />,
  )
  return onEdit
}

function readRows() {
  return within(screen.getByRole('list', { name: 'Capitoli della home' }))
    .getAllByRole('listitem')
    .map((row) => row.textContent)
}

function openChapter(name: string) {
  const list = screen.getByRole('list', { name: 'Capitoli della home' })
  fireEvent.click(within(list).getByRole('button', { name: new RegExp(name) }))
  return screen.getByRole('complementary')
}

test('every chapter has its row, an untranslated one without a name, the hero with the Profile’s headline', () => {
  renderEditor()

  const [hero, ai, contacts] = readRows()
  expect(hero).toContain('00')
  expect(hero).toContain('Software Engineer.')
  expect(ai).toContain('Come uso l’AI')
  expect(contacts).toContain('capitolo 02 senza nome')
})

test('a copy edit hands on only the copy of the chapters edited, never an empty record for the rest', () => {
  const onEdit = renderEditor()
  const typeTitle = (chapter: string, title: string) => {
    const panel = openChapter(chapter)
    fireEvent.change(within(panel).getByLabelText('Titolo'), {
      target: { value: title },
    })
  }

  typeTitle('Come uso', 'Rivedo io.')
  expect(onEdit.mock.lastCall?.[0]).toMatchObject({
    content: { chapters: [{ chapterKey: 'ai', title: 'Rivedo io.' }] },
  })

  typeTitle('senza nome', 'Scrivimi.')
  const edit: unknown = onEdit.mock.lastCall?.[0]
  expect(edit).toMatchObject({
    content: {
      chapters: [
        { chapterKey: 'ai', title: 'Rivedo io.' },
        { chapterKey: 'contatti', title: 'Scrivimi.' },
      ],
    },
  })
})

test('typing the eyebrow, which names the panel, keeps the focus and saves to that chapter', () => {
  const onEdit = renderEditor()
  const panel = openChapter('Come uso')
  const eyebrow = within(panel).getByLabelText('Occhiello')

  eyebrow.focus()
  fireEvent.change(eyebrow, { target: { value: 'IA' } })

  expect(within(panel).getByRole('heading', { name: 'IA' })).toBeDefined()
  expect(document.activeElement).toBe(eyebrow)
  expect(onEdit.mock.lastCall?.[0]).toMatchObject({
    content: { chapters: [{ chapterKey: 'ai', eyebrow: 'IA' }] },
  })
})

test('a chapter with a short name is named by it', () => {
  renderEditor()
  const panel = openChapter('Come uso')

  fireEvent.change(within(panel).getByLabelText('Nome nell’indice'), {
    target: { value: 'AI' },
  })

  expect(within(panel).getByRole('heading', { name: 'AI' })).toBeDefined()
})

test('the eyebrow and the index name say how much of their limit they use', () => {
  renderEditor()
  const panel = openChapter('Come uso')

  expect(within(panel).getByText('13 di 24 caratteri')).toBeDefined()
  expect(
    within(panel).getByText('Vuoto: l’occhiello · 0 di 24 caratteri'),
  ).toBeDefined()
})

const LONG_NAME = 'Lavori scelti, dal 2019 a oggi'

test('an index name past the limit is marked and not saved, while the other fields are', () => {
  const onHeldChange = vi.fn()
  const onEdit = renderEditor({}, onHeldChange)
  const panel = openChapter('Come uso')
  const name = within(panel).getByLabelText('Nome nell’indice')

  fireEvent.change(name, { target: { value: LONG_NAME } })

  expect(name.getAttribute('aria-invalid')).toBe('true')
  expect(
    within(panel).getByText('30 di 24 caratteri: accorcia di 6.'),
  ).toBeDefined()
  expect(onEdit).not.toHaveBeenCalled()
  expect(onHeldChange).toHaveBeenLastCalledWith({
    ai: { indexLabel: LONG_NAME },
  })
  // The rest of the page goes on with what is saved.
  expect(
    within(panel).getByRole('heading', { name: 'Come uso l’AI' }),
  ).toBeDefined()

  fireEvent.change(within(panel).getByLabelText('Titolo'), {
    target: { value: 'Rivedo io.' },
  })
  const edit = onEdit.mock.lastCall?.[0] as PageEdit
  expect(edit.content?.chapters?.[0]).toMatchObject({
    chapterKey: 'ai',
    title: 'Rivedo io.',
  })
  expect(edit.content?.chapters?.[0]?.indexLabel).toBeUndefined()

  fireEvent.change(name, { target: { value: 'AI' } })
  expect(name.getAttribute('aria-invalid')).not.toBe('true')
  expect(onHeldChange).toHaveBeenLastCalledWith({})
  expect(onEdit.mock.lastCall?.[0]).toMatchObject({
    content: { chapters: [{ chapterKey: 'ai', indexLabel: 'AI' }] },
  })
})

test('a held eyebrow comes back marked when the editor opens again', () => {
  renderEditor({ ai: { eyebrow: LONG_NAME } })
  const panel = openChapter('Come uso')
  const eyebrow = within(panel).getByLabelText('Occhiello')

  expect((eyebrow as HTMLInputElement).value).toBe(LONG_NAME)
  expect(eyebrow.getAttribute('aria-invalid')).toBe('true')
  expect(
    within(panel).getByText('30 di 24 caratteri: accorcia di 6.'),
  ).toBeDefined()
})

test('a chapter’s share of the scroll opens it', () => {
  renderEditor()
  const strip = screen.getByRole('group', {
    name: 'Quota di scroll di ogni capitolo',
  })

  fireEvent.click(within(strip).getByRole('button', { name: /^Come uso/ }))

  expect(screen.getByText('Capitolo 01 della home')).toBeDefined()
})

test('moving a chapter announces its new position', () => {
  renderEditor()
  openChapter('Come uso')

  fireEvent.click(
    screen.getByRole('button', { name: 'Sposta giù 01 · Come uso l’AI' }),
  )

  expect(
    screen
      .getByText('02 · Come uso l’AI: posizione 3 di 3')
      .getAttribute('role'),
  ).toBe('status')
})

test('moving a chapter down hands on the reordered list', () => {
  const onEdit = renderEditor()
  openChapter('Come uso')

  fireEvent.click(
    screen.getByRole('button', { name: 'Sposta giù 01 · Come uso l’AI' }),
  )

  expect(readRows()[2]).toContain('Come uso l’AI')
  expect(onEdit).toHaveBeenCalledWith({
    fields: {
      chapters: [
        PAGE_FIELDS.chapters[0],
        PAGE_FIELDS.chapters[2],
        PAGE_FIELDS.chapters[1],
      ],
    },
  })
})

test('the first chapter cannot move up and the last cannot move down', () => {
  renderEditor()
  const isDisabled = (name: string) =>
    screen.getByRole('button', { name }).getAttribute('aria-disabled')

  openChapter('Hero')
  expect(isDisabled('Sposta su 00 · Hero')).toBe('true')
  openChapter('senza nome')
  expect(isDisabled('Sposta giù capitolo 02 senza nome')).toBe('true')
})

test('the hero says its title and copy come from the Profile', () => {
  renderEditor()
  openChapter('Hero')

  expect(screen.getByText('Titolo e testo vengono dal Profilo.')).toBeDefined()
  expect(
    screen.getByRole('link', { name: 'Modificali lì' }).getAttribute('href'),
  ).toBe('/cms/profilo')
})
