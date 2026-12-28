// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { EDITABLE_NOTE } from '../../entities/note/note-draft.fixture'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { NoteSettingsFields } from './note-settings-fields'

const COPY = CMS_MESSAGES.notes.editor.fields

afterEach(cleanup)

function renderFields(linkedProjectKeys: string[] = []) {
  const form = {
    fields: { ...EDITABLE_NOTE.fields, linkedProjectKeys },
    content: EDITABLE_NOTE.content,
    editFields: vi.fn(),
    editContent: vi.fn(),
  }
  render(
    <NoteSettingsFields
      form={form}
      linkableProjects={[
        { key: 'expo', title: 'Expo Mutual TLS' },
        { key: 'sdk', title: 'SDK e-receipts' },
      ]}
    />,
  )
  return form
}

test('the address and the search address are edited apart', () => {
  const form = renderFields()

  fireEvent.change(screen.getByRole('textbox', { name: COPY.slug }), {
    target: { value: 'nuovo' },
  })
  fireEvent.change(screen.getByRole('textbox', { name: COPY.seoSlug }), {
    target: { value: 'ricerca' },
  })

  expect(form.editFields).toHaveBeenCalledWith({ slug: 'nuovo' })
  expect(form.editContent).toHaveBeenCalledWith({ seoSlug: 'ricerca' })
})

test('a slug that is not lowercase words stays, marked, and is never saved', () => {
  const form = renderFields()

  const slug = screen.getByRole('textbox', { name: COPY.slug })
  fireEvent.change(slug, { target: { value: 'Non Va' } })

  expect((slug as HTMLInputElement).value).toBe('Non Va')
  expect(slug.getAttribute('aria-invalid')).toBe('true')
  expect(
    screen.getAllByText(CMS_MESSAGES.checks.findings['note-slug']),
  ).not.toHaveLength(0)
  expect(form.editFields).not.toHaveBeenCalled()
})

test('ticking a project links it beside the ones already linked', () => {
  const form = renderFields(['expo'])

  fireEvent.click(screen.getByRole('checkbox', { name: 'SDK e-receipts' }))
  fireEvent.click(screen.getByRole('checkbox', { name: 'Expo Mutual TLS' }))

  expect(form.editFields).toHaveBeenNthCalledWith(1, {
    linkedProjectKeys: ['expo', 'sdk'],
  })
  expect(form.editFields).toHaveBeenNthCalledWith(2, { linkedProjectKeys: [] })
})
