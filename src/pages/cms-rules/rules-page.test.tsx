// @vitest-environment happy-dom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { RULES_OVERVIEW } from './rules.fixture'
import { RulesPage, type RulesPageProps } from './rules-page'

afterEach(cleanup)

function renderPage(overrides: Partial<RulesPageProps> = {}) {
  const props: RulesPageProps = {
    overview: RULES_OVERVIEW,
    onChooseRuleSetting: vi.fn(() => Promise.resolve()),
    onAddTerm: vi.fn(() => Promise.resolve({ kind: 'added' } as const)),
    onRemoveTerm: vi.fn(() => Promise.resolve({ kind: 'removed' } as const)),
    ...overrides,
  }
  render(<RulesPage {...props} />)
  return props
}

test('Regole shows the checks, the reserved terms and what the AI may do', () => {
  renderPage()

  expect(
    screen.getByRole('heading', { level: 1, name: 'Regole di pubblicazione' }),
  ).toBeDefined()
  expect(
    screen.getByRole('list', { name: 'Controlli di pubblicazione' }),
  ).toBeDefined()
  expect(
    screen.getByRole('heading', { level: 2, name: 'Termini riservati' }),
  ).toBeDefined()
  expect(screen.getByText('Pubblicare')).toBeDefined()
})

test('a choice that does not save says so', async () => {
  renderPage({
    onChooseRuleSetting: vi.fn(() => Promise.reject(new Error('offline'))),
  })

  fireEvent.click(
    screen.getByRole('switch', { name: 'Attivo: Traduzioni mancanti' }),
  )

  expect(await screen.findByText('Scelta non salvata: riprova.')).toBeDefined()
})

test('a later save that fails takes "Salvato" away', async () => {
  const onChooseRuleSetting = vi
    .fn<RulesPageProps['onChooseRuleSetting']>()
    .mockResolvedValueOnce()
    .mockRejectedValue(new Error('offline'))
  renderPage({ onChooseRuleSetting })
  const choose = () => {
    fireEvent.click(
      screen.getByRole('switch', { name: 'Attivo: Traduzioni mancanti' }),
    )
  }

  choose()
  await screen.findByText(/^Salvato/)
  // The switch drops a click while the save it shows is still settling.
  await waitFor(() => {
    choose()
    expect(onChooseRuleSetting).toHaveBeenCalledTimes(2)
  })
  await screen.findByText('Scelta non salvata: riprova.')

  expect(screen.queryByText(/^Salvato/)).toBeNull()
})
