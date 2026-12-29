// @vitest-environment happy-dom
import { act, cleanup, fireEvent, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, expect, test, vi } from 'vitest'

import {
  closeTab,
  renderInLeaveGuard,
} from '../../entities/draft/leave-guard.fixture'
import { GlossaryPanel } from './glossary-panel'
import { GLOSSARY } from './translations.fixture'
import { useKeptGlossaryDraft } from './use-kept-glossary-draft'

afterEach(cleanup)

const onSave = vi.fn(() => Promise.resolve({ kind: 'saved' } as const))

/** The glossary as the page renders it: its draft outlives the panel. */
function Glossary() {
  const [isOpen, setIsOpen] = useState(true)
  const [draft, keepDraft] = useKeptGlossaryDraft()
  return isOpen ? (
    <GlossaryPanel
      entries={GLOSSARY}
      keptDraft={draft}
      onKeepDraft={keepDraft}
      onClose={() => {
        setIsOpen(false)
      }}
      onSave={onSave}
      onRemove={vi.fn()}
    />
  ) : null
}

async function typeTerm(term: string) {
  const router = renderInLeaveGuard(<Glossary />, '/cms/traduzioni')
  fireEvent.change(await screen.findByLabelText(/Termine/), {
    target: { value: term },
  })
  return router
}

test('another page asks first for a term typed in the glossary', async () => {
  const router = await typeTerm('commit')

  act(() => {
    void router.navigate({ to: '/cms' })
  })

  expect(
    await screen.findByRole('dialog', { name: 'Uscire senza salvare?' }),
  ).toBeDefined()
  expect(onSave).not.toHaveBeenCalled()
})

test('a closing tab is warned of a term typed in a closed glossary', async () => {
  await typeTerm('commit')

  fireEvent.click(screen.getByRole('button', { name: 'Chiudi' }))

  expect(closeTab()).toBe(true)
})

test('a closing tab is not warned of an empty glossary form', async () => {
  await typeTerm('   ')

  expect(closeTab()).toBe(false)
})

test('after a term is added there is nothing to ask', async () => {
  await typeTerm('commit')

  fireEvent.click(screen.getByRole('button', { name: 'Aggiungi al glossario' }))

  expect(await screen.findByText('Termine salvato.')).toBeDefined()
  expect(closeTab()).toBe(false)
})
