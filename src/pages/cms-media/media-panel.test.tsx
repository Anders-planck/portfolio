// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ConvexError } from 'convex/values'
import { afterEach, expect, test, vi } from 'vitest'

import {
  CV_ENTRY,
  MEDIA_LIMITS,
  SCREENSHOT_ENTRY,
} from '../../entities/media/media.fixture'
import type {
  AltSaveOutcome,
  MediaEntry,
} from '../../entities/media/media-library-query-options'
import { RefusalBoundary } from '../../shared/convex/refusal-boundary.fixture'
import { MediaPanel } from './media-panel'
import { useAltDrafts } from './use-alt-drafts'

afterEach(cleanup)

const SAVED: AltSaveOutcome = { kind: 'saved', savedAt: 1 }

/** The panel on the drafts the page keeps for it. */
function Panel({
  entry = SCREENSHOT_ENTRY,
  onSaveAlt,
  onClose = vi.fn(),
  onRemove = vi.fn(),
  isOpen = true,
}: {
  entry?: MediaEntry
  onSaveAlt: (edit: { locale: string; alt: string }) => Promise<AltSaveOutcome>
  onClose?: () => void
  onRemove?: () => void
  isOpen?: boolean
}) {
  const drafts = useAltDrafts(
    ({ locale, alt }) => onSaveAlt({ locale, alt }),
    MEDIA_LIMITS.maxAltLength,
  )
  return isOpen ? (
    <MediaPanel
      entry={entry}
      maxAltLength={MEDIA_LIMITS.maxAltLength}
      drafts={drafts}
      onClose={onClose}
      file={{
        limits: MEDIA_LIMITS,
        onCreateUploadUrl: vi.fn(),
        onCompleteUpload: vi.fn(),
        onRemove,
      }}
    />
  ) : null
}

function renderPanel(onSaveAlt: () => Promise<AltSaveOutcome>) {
  const onClose = vi.fn()
  render(
    <RefusalBoundary>
      <Panel onSaveAlt={onSaveAlt} onClose={onClose} />
    </RefusalBoundary>,
  )
  return onClose
}

test('each locale opens with its saved alt', () => {
  renderPanel(vi.fn())

  expect(
    screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Alt · Italiano' })
      .value,
  ).toBe('Chat di Bussola')
  expect(
    screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Alt · English' })
      .value,
  ).toBe('')
})

test('a changed alt saves when the field loses focus, and says so', async () => {
  const onSaveAlt = vi.fn(() => Promise.resolve(SAVED))
  renderPanel(onSaveAlt)
  const english = screen.getByRole('textbox', { name: 'Alt · English' })

  fireEvent.change(english, { target: { value: 'Bussola chat' } })
  fireEvent.blur(english)

  expect(await screen.findByText('Salvato')).toBeDefined()
  expect(onSaveAlt).toHaveBeenCalledWith({ locale: 'en', alt: 'Bussola chat' })
})

test('leaving a field unchanged saves nothing', () => {
  const onSaveAlt = vi.fn(() => Promise.resolve(SAVED))
  renderPanel(onSaveAlt)

  fireEvent.blur(screen.getByRole('textbox', { name: 'Alt · Italiano' }))

  expect(onSaveAlt).not.toHaveBeenCalled()
})

test('a failed save says so', async () => {
  renderPanel(() => Promise.reject(new Error('offline')))
  const german = screen.getByRole('textbox', { name: 'Alt · Deutsch' })

  fireEvent.change(german, { target: { value: 'Chat' } })
  fireEvent.blur(german)

  expect(await screen.findByText('Non salvato. Riprova.')).toBeDefined()
})

test('the close button closes the dialog', () => {
  const onClose = renderPanel(vi.fn())

  // Astryx's own label: English here, Italian under the CMS locale provider.
  fireEvent.click(screen.getByRole('button', { name: /^(close|chiudi)$/i }))

  expect(onClose).toHaveBeenCalled()
})

test('a backend refusal goes to the error boundary, not to "Non salvato"', async () => {
  renderPanel(() => Promise.reject(new ConvexError({ kind: 'not-owner' })))
  const english = screen.getByRole('textbox', { name: 'Alt · English' })

  fireEvent.change(english, { target: { value: 'Chat' } })
  fireEvent.blur(english)

  expect(await screen.findByText('refused: not-owner')).toBeDefined()
  // The editor gave way to the boundary instead of offering a retry.
  expect(screen.queryByRole('textbox')).toBeNull()
})

test('alt with a reserved term is refused and the field says why', async () => {
  renderPanel(() =>
    Promise.resolve<AltSaveOutcome>({
      kind: 'refused',
      reason: 'reserved-term',
    }),
  )
  const italian = screen.getByRole('textbox', { name: 'Alt · Italiano' })

  fireEvent.change(italian, { target: { value: 'Il logo' } })
  fireEvent.blur(italian)

  expect(
    await screen.findByText(
      'Non salvato: il testo contiene un termine riservato. Riscrivilo senza.',
    ),
  ).toBeDefined()
})

test('an empty alt is refused and the field says why', async () => {
  renderPanel(() =>
    Promise.resolve<AltSaveOutcome>({ kind: 'refused', reason: 'empty' }),
  )
  const italian = screen.getByRole('textbox', { name: 'Alt · Italiano' })

  fireEvent.change(italian, { target: { value: '  ' } })
  fireEvent.blur(italian)

  expect(
    await screen.findByText(
      'Il testo alternativo non può essere vuoto: descrivi cosa mostra l’immagine.',
    ),
  ).toBeDefined()
})

const TO_REVIEW_ENTRY = {
  ...SCREENSHOT_ENTRY,
  alts: [
    { locale: 'it', alt: 'Chat di Bussola', reviewState: 'to-review' },
  ] as typeof SCREENSHOT_ENTRY.alts,
}

test('an alt still to review can be marked as reviewed, which saves it as it is', async () => {
  const onSaveAlt = vi.fn(() => Promise.resolve(SAVED))
  render(
    <RefusalBoundary>
      <Panel entry={TO_REVIEW_ENTRY} onSaveAlt={onSaveAlt} />
    </RefusalBoundary>,
  )

  fireEvent.click(
    screen.getByRole('button', { name: 'Segna come rivista: Italiano' }),
  )

  expect(await screen.findByText('Salvato')).toBeDefined()
  expect(onSaveAlt).toHaveBeenCalledWith({
    locale: 'it',
    alt: 'Chat di Bussola',
  })
})

test('a reviewed alt has nothing to mark', () => {
  renderPanel(vi.fn())

  expect(
    screen.queryByRole('button', { name: /Segna come rivista/ }),
  ).toBeNull()
})

test('an alt written by the assistant replaces what the field shows, and is not saved again', () => {
  const onSaveAlt = vi.fn(() => Promise.resolve(SAVED))
  const { rerender } = render(
    <RefusalBoundary>
      <Panel onSaveAlt={onSaveAlt} />
    </RefusalBoundary>,
  )
  const italian = screen.getByRole<HTMLTextAreaElement>('textbox', {
    name: 'Alt · Italiano',
  })
  // Typed and not sent: the text written elsewhere wins over it.
  fireEvent.change(italian, { target: { value: 'Vecchio testo' } })

  rerender(
    <RefusalBoundary>
      <Panel
        entry={{
          ...SCREENSHOT_ENTRY,
          alts: [
            { locale: 'it', alt: 'Una chat aperta', reviewState: 'to-review' },
          ],
        }}
        onSaveAlt={onSaveAlt}
      />
    </RefusalBoundary>,
  )
  fireEvent.blur(italian)

  expect(italian.value).toBe('Una chat aperta')
  expect(onSaveAlt).not.toHaveBeenCalled()
})

test('a text still in its field is saved when the panel goes away', () => {
  const onSaveAlt = vi.fn(() => Promise.resolve(SAVED))
  const { rerender } = render(<Panel onSaveAlt={onSaveAlt} />)
  fireEvent.change(screen.getByRole('textbox', { name: 'Alt · English' }), {
    target: { value: 'Chat' },
  })

  rerender(<Panel onSaveAlt={onSaveAlt} isOpen={false} />)

  expect(onSaveAlt).toHaveBeenCalledExactlyOnceWith({
    locale: 'en',
    alt: 'Chat',
  })
})

test('a refused text is still there when the panel is opened again', async () => {
  const onSaveAlt = vi.fn(() =>
    Promise.resolve<AltSaveOutcome>({
      kind: 'refused',
      reason: 'reserved-term',
    }),
  )
  const { rerender } = render(<Panel onSaveAlt={onSaveAlt} />)
  const english = () =>
    screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Alt · English' })
  fireEvent.change(english(), { target: { value: 'Il logo' } })
  fireEvent.blur(english())
  await screen.findByText(/termine riservato/)

  rerender(<Panel onSaveAlt={onSaveAlt} isOpen={false} />)
  rerender(<Panel onSaveAlt={onSaveAlt} />)

  expect(english().value).toBe('Il logo')
  expect(screen.getByText(/termine riservato/)).toBeDefined()
  expect(onSaveAlt).toHaveBeenCalledOnce()
})

test('an unused media says so, and «Elimina» asks to delete it', () => {
  const onRemove = vi.fn()
  render(
    <RefusalBoundary>
      <Panel onSaveAlt={vi.fn()} onRemove={onRemove} />
    </RefusalBoundary>,
  )

  expect(screen.getByText('Non è usata da nessuna parte.')).toBeDefined()
  expect(
    screen.getByText(
      'Sostituisci tiene alt, usi e codice. Non è usata da nessuna parte: puoi eliminarla.',
    ),
  ).toBeDefined()
  expect(
    screen.getByRole('button', { name: 'Sostituisci il file' }),
  ).toBeDefined()
  fireEvent.click(screen.getByRole('button', { name: 'Elimina' }))

  expect(onRemove).toHaveBeenCalled()
})

test('a media in use cannot be deleted, and says where to remove it first', () => {
  render(
    <RefusalBoundary>
      <Panel entry={CV_ENTRY} onSaveAlt={vi.fn()} />
    </RefusalBoundary>,
  )

  expect(
    screen.getByText(
      'Sostituisci tiene alt, usi e codice. È usata in 1 posto: toglila da lì prima di eliminarla.',
    ),
  ).toBeDefined()
  expect(
    screen
      .getByRole<HTMLButtonElement>('button', { name: 'Elimina' })
      .getAttribute('aria-disabled') ?? 'false',
  ).not.toBe('false')
})

test('an alt over the limit stays in the field, marked, and is not saved', () => {
  const onSaveAlt = vi.fn()
  renderPanel(onSaveAlt)
  const italian = screen.getByRole('textbox', { name: 'Alt · Italiano' })

  fireEvent.change(italian, { target: { value: 'a'.repeat(12) } })
  expect(screen.getByText('12 di 300 caratteri')).toBeDefined()

  fireEvent.change(italian, { target: { value: 'a'.repeat(301) } })
  fireEvent.blur(italian)

  expect(screen.getByText('301 di 300 caratteri: accorcia di 1.')).toBeDefined()
  expect(italian.getAttribute('aria-invalid')).toBe('true')
  expect(screen.getByText('Troppo lungo')).toBeDefined()
  expect(screen.getByText('Non salvato')).toBeDefined()
  expect(screen.getByText('L’alt in italiano è troppo lungo.')).toBeDefined()
  expect(
    screen.getByText(
      'Finché non lo accorci non viene salvato, e la pagina che usa l’immagine non si può pubblicare.',
    ),
  ).toBeDefined()
  expect(onSaveAlt).not.toHaveBeenCalled()
})
