// @vitest-environment happy-dom
import { act, renderHook } from '@testing-library/react'
import { expect, test, vi } from 'vitest'

import type { EditableNote } from '../../entities/note/note-draft'
import { EDITABLE_NOTE } from '../../entities/note/note-draft.fixture'
import type { Locale } from '../../shared/i18n/locale'
import { useNoteForm } from './use-note-form'

const NEW_NOTE: EditableNote = {
  ...EDITABLE_NOTE,
  fields: { ...EDITABLE_NOTE.fields, slug: '' },
  content: { ...EDITABLE_NOTE.content, title: '' },
}

function renderForm(draft: EditableNote, locale: Locale = 'it') {
  const queueEdit = vi.fn()
  const { result } = renderHook(() =>
    useNoteForm({ draft, locale, saveState: { kind: 'unsaved' }, queueEdit }),
  )
  return { form: () => result.current, queueEdit }
}

test('a new note’s slug comes from its Italian title, saved with it', () => {
  const { form, queueEdit } = renderForm(NEW_NOTE)

  act(() => {
    form().editContent({ title: 'Il metodo' })
  })
  act(() => {
    form().editContent({ title: 'Il metodo, già provato' })
  })

  expect(form().fields.slug).toBe('il-metodo-gia-provato')
  expect(queueEdit).toHaveBeenLastCalledWith(
    {
      fields: { slug: 'il-metodo-gia-provato' },
      content: { title: 'Il metodo, già provato' },
    },
    {},
  )
})

test('once the owner edits the slug, the title no longer changes it', () => {
  const { form, queueEdit } = renderForm(NEW_NOTE)

  act(() => {
    form().editContent({ title: 'Il metodo' })
  })
  act(() => {
    form().editFields({ slug: 'metodo' })
  })
  act(() => {
    form().editContent({ title: 'Il metodo rivisto' })
  })

  expect(form().fields.slug).toBe('metodo')
  expect(queueEdit).toHaveBeenLastCalledWith(
    { content: { title: 'Il metodo rivisto' } },
    {},
  )
})

test('a slug that is not the title’s stays when the title changes', () => {
  const { form } = renderForm(EDITABLE_NOTE)

  act(() => {
    form().editContent({ title: 'Un altro titolo' })
  })

  expect(form().fields.slug).toBe('review-agenti')
})

test('a published note keeps its address when its title changes', () => {
  const { form } = renderForm({
    ...NEW_NOTE,
    fields: { ...NEW_NOTE.fields, slug: 'il-metodo' },
    content: { ...NEW_NOTE.content, title: 'Il metodo' },
    publication: { kind: 'published', publishedAt: 1, scheduledEditAt: null },
  })

  act(() => {
    form().editContent({ title: 'Il metodo rivisto' })
  })

  expect(form().fields.slug).toBe('il-metodo')
})

test('a note taken off the site keeps the address it had when its title changes', () => {
  const { form } = renderForm({
    ...NEW_NOTE,
    fields: { ...NEW_NOTE.fields, slug: 'il-metodo' },
    content: { ...NEW_NOTE.content, title: 'Il metodo' },
    publication: { kind: 'draft' },
    wasReleased: true,
  })

  act(() => {
    form().editContent({ title: 'Il metodo rivisto' })
  })

  expect(form().fields.slug).toBe('il-metodo')
})

test('a title in another language leaves the slug, the Italian address', () => {
  const { form } = renderForm(NEW_NOTE, 'en')

  act(() => {
    form().editContent({ title: 'The method' })
  })

  expect(form().fields.slug).toBe('')
})

test('a text is sent with the saved one it was typed over, the first time only', () => {
  const { form, queueEdit } = renderForm(EDITABLE_NOTE)

  act(() => {
    form().editContent({ summary: 'Errori tipici, e come li vedo.' })
  })
  act(() => {
    form().editContent({ summary: 'Errori tipici, e come li fermo.' })
  })

  expect(queueEdit).toHaveBeenNthCalledWith(
    1,
    { content: { summary: 'Errori tipici, e come li vedo.' } },
    { summary: 'Errori tipici.' },
  )
  expect(queueEdit).toHaveBeenNthCalledWith(
    2,
    { content: { summary: 'Errori tipici, e come li fermo.' } },
    {},
  )
})
