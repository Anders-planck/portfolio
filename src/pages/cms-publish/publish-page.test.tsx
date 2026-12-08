// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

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
          isNew: true,
          changes: [],
        },
        {
          collection: 'profile',
          key: 'main',
          title: 'Anders',
          revision: 5,
          isNew: false,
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

  fireEvent.click(screen.getByRole('checkbox', { name: /Profilo · Anders/ }))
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
