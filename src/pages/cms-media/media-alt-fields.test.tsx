// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { SCREENSHOT_ENTRY } from '../../entities/media/media.fixture'
import { CMS_MEDIA_MESSAGES } from '../../shared/i18n/cms-media-messages'
import { AltFields, type RenderAssistant } from './media-alt-fields'

const COPY = CMS_MEDIA_MESSAGES.panel

afterEach(cleanup)

function renderFields(renderAssistant?: RenderAssistant) {
  const drafts = {
    read: () => ({
      text: '',
      base: '',
      sent: null,
      saveState: 'unchanged' as const,
    }),
    edit: vi.fn(),
    commit: vi.fn(),
    hasUnsaved: () => false,
    markReviewed: vi.fn(() => Promise.resolve()),
    save: vi.fn(),
    keptFields: () => [],
    sending: () => undefined,
  }
  render(
    <AltFields
      entry={SCREENSHOT_ENTRY}
      maxAltLength={300}
      drafts={drafts}
      renderAssistant={renderAssistant}
    />,
  )
  return drafts
}

test('four alts, warning about the missing ones, without an assistant', () => {
  renderFields()

  expect(screen.getAllByRole('textbox')).toHaveLength(4)
  expect(screen.getByText(COPY.missingOthers)).toBeDefined()
  expect(
    screen.queryByRole('button', { name: COPY.otherAssistants }),
  ).toBeNull()
})

test('the Italian assistant says what it does and that edits stay in draft', () => {
  const asked = vi.fn<RenderAssistant>(() => null)
  renderFields(asked)

  expect(asked).toHaveBeenCalledWith(
    expect.objectContaining({
      locale: 'it',
      hint: 'Guarda l’immagine e propone un testo. Non aggiunge numeri: se servono, li prende dalle Fonti.',
      footnote: 'Un alt salvato va subito online.',
    }),
  )
})

test('the other languages get their assistant on demand, which fills their field', () => {
  const drafts = renderFields(({ locale, onApply }) => (
    <button
      type="button"
      onClick={() => {
        onApply('Proposta')
      }}
    >
      {`assistente ${locale}`}
    </button>
  ))
  expect(screen.queryByRole('button', { name: 'assistente en' })).toBeNull()

  fireEvent.click(screen.getByRole('button', { name: COPY.otherAssistants }))
  fireEvent.click(screen.getByRole('button', { name: 'assistente en' }))

  expect(drafts.edit).toHaveBeenCalledWith(
    { mediaId: SCREENSHOT_ENTRY.mediaId, locale: 'en', savedAlt: '' },
    'Proposta',
  )
})
