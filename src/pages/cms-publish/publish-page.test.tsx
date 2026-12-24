// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import type { Id } from '../../../convex/_generated/dataModel'
import { CmsNoticeSlot } from '../../shared/ui/cms/cms-shell-notice'
import { PublishPage, type PublishPageProps } from './publish-page'

afterEach(cleanup)

function renderPage(overrides: Partial<PublishPageProps> = {}) {
  const onPublish = vi.fn(() => Promise.resolve())
  render(
    <PublishPage
      documents={[
        {
          collection: 'note',
          key: 'uno',
          title: 'Una nota',
          revision: 3,
          change: 'new',
          changes: [],
        },
        {
          collection: 'profile',
          key: 'main',
          title: 'Anders',
          revision: 5,
          change: 'edited',
          changes: [],
        },
      ]}
      findings={[]}
      releases={[]}
      violations={[]}
      publishState={{ kind: 'idle' }}
      hasRolledBack={false}
      onPublish={onPublish}
      onRollback={vi.fn()}
      {...overrides}
    />,
  )
  return { onPublish }
}

test('every pending document is chosen to begin with and publishing sends them at their revision', () => {
  const { onPublish } = renderPage()

  fireEvent.click(screen.getByRole('button', { name: 'Pubblica ora' }))

  expect(onPublish).toHaveBeenCalledWith(
    [
      { collection: 'note', key: 'uno', revision: 3 },
      { collection: 'profile', key: 'main', revision: 5 },
    ],
    { note: '' },
  )
})

test('a document taken out of the choice is left out of the release', () => {
  const { onPublish } = renderPage()

  fireEvent.click(screen.getByRole('checkbox', { name: 'Includi Anders' }))
  fireEvent.click(screen.getByRole('button', { name: 'Pubblica ora' }))

  expect(onPublish).toHaveBeenCalledWith(
    [{ collection: 'note', key: 'uno', revision: 3 }],
    { note: '' },
  )
})

test('a rule that blocks a document keeps it out of the release', () => {
  const { onPublish } = renderPage({
    findings: [
      {
        rule: 'reserved-term',
        severity: 'block',
        field: 'subtitle',
        locale: 'it',
        message: 'x',
        collection: 'profile',
        key: 'main',
      },
    ],
  })

  fireEvent.click(screen.getByRole('button', { name: 'Pubblica ora' }))

  expect(onPublish).toHaveBeenCalledWith(
    [{ collection: 'note', key: 'uno', revision: 3 }],
    { note: '' },
  )
})

test('after a rollback the page says the site went back', () => {
  renderPage({ hasRolledBack: true, documents: [] })

  expect(screen.getByText('Il sito è tornato indietro.')).toBeDefined()
})

const WARNING = {
  rule: 'placeholder',
  severity: 'warn' as const,
  field: 'title',
  locale: 'it' as const,
  message: 'x',
  collection: 'note' as const,
  key: 'uno',
}

const PROPS: PublishPageProps = {
  documents: [
    {
      collection: 'note',
      key: 'uno',
      title: 'Una nota',
      revision: 3,
      change: 'new',
      changes: [],
    },
  ],
  findings: [],
  releases: [],
  violations: [],
  publishState: { kind: 'idle' },
  hasRolledBack: false,
  onPublish: () => Promise.resolve(),
  onRollback: () => undefined,
}

test('warnings are said before anything is opened', () => {
  render(
    <CmsNoticeSlot value={{ slot: document.body, setIsTaken: () => undefined }}>
      <PublishPage {...PROPS} findings={[WARNING]} />
    </CmsNoticeSlot>,
  )

  expect(screen.getByText(/1 avviso nelle righe qui sotto\./)).toBeDefined()
  expect(screen.getByText(/Nota · .*1 avviso$/)).toBeDefined()
})

test('the panel of a document that left the list does not reopen', () => {
  const { rerender } = render(<PublishPage {...PROPS} />)
  fireEvent.click(screen.getByRole('button', { name: /^Una nota/ }))
  expect(screen.getByRole('link', { name: 'Apri l’editor' })).toBeDefined()

  rerender(<PublishPage {...PROPS} documents={[]} />)
  rerender(<PublishPage {...PROPS} />)

  expect(screen.queryByRole('link', { name: 'Apri l’editor' })).toBeNull()
})

const REPLACED = {
  mediaId: 'media-1' as Id<'media'>,
  fileName: 'pannello-comanda.png',
  objectKey: 'media/2/pannello-comanda.png',
  from: { bytes: 301_000, widthPx: 1440, heightPx: 900, preview: null },
  to: { bytes: 318_000, widthPx: 1440, heightPx: 900, preview: null },
  usages: [
    {
      collection: 'note' as const,
      key: 'comanda',
      field: 'body',
      title: 'Comanda',
      locale: 'it' as const,
      state: 'live' as const,
    },
  ],
}

test('a replaced file is a change of its own, chosen with the documents', () => {
  const { onPublish } = renderPage({ media: [REPLACED] })

  expect(screen.getByText('3 modifiche')).toBeDefined()
  expect(screen.getByText('Media · file sostituito')).toBeDefined()
  fireEvent.click(screen.getByRole('button', { name: 'Pubblica ora' }))
  expect(onPublish).toHaveBeenLastCalledWith(
    [
      { collection: 'note', key: 'uno', revision: 3 },
      { collection: 'profile', key: 'main', revision: 5 },
    ],
    {
      note: '',
      media: [
        { mediaId: 'media-1', objectKey: 'media/2/pannello-comanda.png' },
      ],
    },
  )
})

test('a replaced file taken out of the choice stays a draft', () => {
  const { onPublish } = renderPage({ media: [REPLACED] })

  fireEvent.click(
    screen.getByRole('checkbox', { name: 'Includi pannello-comanda.png' }),
  )
  fireEvent.click(screen.getByRole('button', { name: 'Pubblica ora' }))
  expect(onPublish).toHaveBeenLastCalledWith(
    [
      { collection: 'note', key: 'uno', revision: 3 },
      { collection: 'profile', key: 'main', revision: 5 },
    ],
    { note: '' },
  )
})

test('a replaced file opens to the file before and after, and to Media', () => {
  renderPage({ media: [REPLACED] })

  fireEvent.click(screen.getByText('pannello-comanda.png'))

  expect(screen.getByRole('heading', { name: 'Cosa cambia' })).toBeDefined()
  expect(screen.getByText('301 KB · 1440 × 900')).toBeDefined()
  expect(screen.getByText('318 KB · 1440 × 900')).toBeDefined()
  expect(
    screen.getByText(
      'Alt, usi e codice restano gli stessi. Dopo la pubblicazione il sito mostra il file nuovo in Comanda · testo.',
    ),
  ).toBeDefined()
  expect(
    screen.getByRole('link', { name: 'Apri in Media' }).getAttribute('href'),
  ).toBe('/cms/media')
})
