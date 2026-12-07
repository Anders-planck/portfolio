// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { HOME_EDITOR_LIMITS } from '../../entities/home/home.fixture'
import { PageEditor } from './page-editor'
import { PAGE_CONTENT, PAGE_FIELDS } from './page-editor.fixture'

afterEach(cleanup)

function renderEditor() {
  const onEdit = vi.fn()
  render(
    <PageEditor
      initialFields={PAGE_FIELDS}
      initialContent={PAGE_CONTENT}
      limits={HOME_EDITOR_LIMITS}
      onEdit={onEdit}
    />,
  )
  return onEdit
}

function readChapterHeadings() {
  return screen
    .getAllByRole('heading', { level: 3 })
    .map((heading) => heading.textContent)
}

test('every chapter opens with its copy, an untranslated one empty', () => {
  renderEditor()

  expect(readChapterHeadings()).toEqual([
    '00 · Hero',
    '01 · Come uso l’AI',
    '02 · capitolo senza nome',
  ])
})

function findTitleInput(index: number) {
  // The hero takes its title from the Profile: the first title is the AI's.
  const title = screen.getAllByLabelText('Titolo')[index]
  if (title === undefined) {
    throw new Error('Expected a chapter title')
  }
  return title
}

test('a copy edit hands on only the copy of the chapters edited, never an empty record for the rest', () => {
  const onEdit = renderEditor()

  fireEvent.change(findTitleInput(0), { target: { value: 'Rivedo io.' } })
  expect(onEdit.mock.lastCall?.[0]).toMatchObject({
    content: { chapters: [{ chapterKey: 'ai', title: 'Rivedo io.' }] },
  })

  fireEvent.change(findTitleInput(1), { target: { value: 'Scrivimi.' } })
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

test('moving a chapter announces its new position', () => {
  renderEditor()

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

  fireEvent.click(
    screen.getByRole('button', { name: 'Sposta giù 01 · Come uso l’AI' }),
  )

  expect(readChapterHeadings()[2]).toBe('02 · Come uso l’AI')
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

  expect(isDisabled('Sposta su 00 · Hero')).toBe('true')
  expect(isDisabled('Sposta giù 02 · capitolo senza nome')).toBe('true')
})

test('the hero says its title and copy come from the Profile', () => {
  renderEditor()

  expect(
    screen.getByText(
      'Titolo e testo arrivano dal Profilo (hero della home): si modificano lì.',
    ),
  ).toBeDefined()
})
