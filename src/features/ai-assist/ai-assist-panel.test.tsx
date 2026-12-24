// @vitest-environment happy-dom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'

import type { Id } from '../../../convex/_generated/dataModel'
import { AiAssistPanel, type AiAssistPanelProps } from './ai-assist-panel'
import type {
  AiCommands,
  AiDecisionOutcome,
  AiStartOutcome,
  AiStatus,
  AiSuggestion,
} from './ai-assist-types'

afterEach(cleanup)

const SUGGESTION_ID = 'suggestion-1' as Id<'aiSuggestions'>
const BEFORE = 'Un modulo Expo per il certificato client.'
const AFTER = 'Un modulo Expo che usa un certificato client.'

const STATUS: AiStatus = {
  isConfigured: true,
  budgetUsd: 10,
  spentUsd: 0.5,
  pendingCount: 0,
  requestCount: 3,
}

function toSuggestion(overrides: Partial<AiSuggestion> = {}): AiSuggestion {
  return {
    id: SUGGESTION_ID,
    target: {
      kind: 'field',
      collection: 'project',
      key: 'expo',
      field: 'subtitle',
      locale: 'it',
    },
    mode: 'rewrite',
    status: 'ready',
    before: BEFORE,
    after: AFTER,
    rationale: 'Più diretta.',
    model: 'claude-sonnet-5-5',
    estimatedCostUsd: 0.0123,
    createdAt: 1,
    ...overrides,
  }
}

const DONE_ACCEPTED: AiDecisionOutcome = { kind: 'done', status: 'accepted' }
const STARTED: AiStartOutcome = { kind: 'started', suggestionId: SUGGESTION_ID }

function toCommands(overrides: Partial<AiCommands> = {}): AiCommands {
  return {
    start: vi.fn(() => Promise.resolve(STARTED)),
    retry: vi.fn(() => Promise.resolve(STARTED)),
    cancel: vi.fn(() =>
      Promise.resolve({ kind: 'done', status: 'cancelled' } as const),
    ),
    accept: vi.fn(() => Promise.resolve(DONE_ACCEPTED)),
    reject: vi.fn(() =>
      Promise.resolve({ kind: 'done', status: 'rejected' } as const),
    ),
    undo: vi.fn(() =>
      Promise.resolve({ kind: 'done', status: 'ready' } as const),
    ),
    ...overrides,
  }
}

function renderPanel(overrides: Partial<AiAssistPanelProps> = {}) {
  const props: AiAssistPanelProps = {
    modes: ['rewrite', 'shorten'],
    status: STATUS,
    hasLoadFailed: false,
    suggestion: undefined,
    currentText: BEFORE,
    commands: toCommands(),
    onApply: vi.fn(),
    ...overrides,
  }
  render(<AiAssistPanel {...props} />)
  return props
}

function isDisabled(button: HTMLElement) {
  return (
    button.hasAttribute('disabled') ||
    button.getAttribute('aria-disabled') === 'true'
  )
}

function liveRegionText() {
  return Array.from(document.querySelectorAll('[aria-live]'))
    .map((region) => region.textContent)
    .join('|')
}

describe('asking', () => {
  test('offers the requests of the place and says it only proposes', () => {
    renderPanel()

    expect(screen.getByRole('button', { name: 'Riscrivi' })).toBeDefined()
    expect(screen.getByRole('button', { name: 'Accorcia' })).toBeDefined()
    expect(screen.getByText('propone · decidi tu')).toBeDefined()
    expect(screen.getByText(/Non aggiunge numeri/)).toBeDefined()
  })

  test('a screen with its own foot line shows that one', () => {
    renderPanel({ footnote: 'Resta in bozza.' })

    expect(screen.getByText('Resta in bozza.')).toBeDefined()
    expect(screen.queryByText(/Non aggiunge numeri/)).toBeNull()
  })

  test('a request goes to the backend with its mode', async () => {
    const props = renderPanel()

    fireEvent.click(screen.getByRole('button', { name: 'Accorcia' }))

    await waitFor(() => {
      expect(props.commands.start).toHaveBeenCalledWith('shorten')
    })
  })

  test('a refused request says why in the owner’s words', async () => {
    renderPanel({
      commands: toCommands({
        start: vi.fn(() =>
          Promise.resolve({
            kind: 'refused',
            reason: 'reserved-project',
          } as const),
        ),
      }),
    })

    fireEvent.click(screen.getByRole('button', { name: 'Riscrivi' }))

    expect(await screen.findByText(/progetto è riservato/)).toBeDefined()
  })

  test('a call that fails says so and can be repeated', async () => {
    renderPanel({
      commands: toCommands({
        start: vi.fn(() => Promise.reject(new Error('network'))),
      }),
    })

    fireEvent.click(screen.getByRole('button', { name: 'Riscrivi' }))

    expect(await screen.findByText(/Non sono riuscito/)).toBeDefined()
  })

  test('without a key the panel says it is not active and offers nothing', () => {
    renderPanel({ status: { ...STATUS, isConfigured: false } })

    expect(screen.getByText(/non è ancora attivo/)).toBeDefined()
    expect(screen.queryByRole('button', { name: 'Riscrivi' })).toBeNull()
  })

  test('while a run is going the requests wait', () => {
    renderPanel({
      suggestion: toSuggestion({ status: 'running', after: 'Un modulo' }),
    })

    const button = screen.getByRole('button', { name: 'Riscrivi' })
    expect(isDisabled(button)).toBe(true)
  })
})

describe('before there is anything to show', () => {
  test('while the status loads the panel says so', () => {
    renderPanel({ status: undefined })

    expect(screen.getByText(/Sto controllando/)).toBeDefined()
  })

  test('when the assistant cannot be read the panel says so, not that it loads', () => {
    renderPanel({ status: undefined, hasLoadFailed: true })

    expect(screen.getByText(/Non riesco a leggere l’assistente/)).toBeDefined()
    expect(screen.queryByText(/Sto controllando/)).toBeNull()
  })
})

describe('reading a proposal', () => {
  test('reads in one order: ready with model and cost, the proposal, why, the decision, the budget', () => {
    renderPanel({ suggestion: toSuggestion() })

    const text = document.body.textContent
    const order = [
      'Proposta pronta · sonnet-5-5 · costo stimato',
      'Proposta',
      AFTER,
      'Perché.',
      'Accetta',
      'Rifiuta',
      'Rigenera',
      'Questo mese',
    ].map((part) => text.indexOf(part))
    expect(order.every((at) => at >= 0)).toBe(true)
    expect(order).toEqual([...order].sort((first, second) => first - second))
    expect(screen.queryByText(BEFORE)).toBeNull()
    expect(screen.queryByText('Testo attuale')).toBeNull()
  })

  test('while a proposal waits, the requests and the foot note are not shown', () => {
    renderPanel({ suggestion: toSuggestion() })

    expect(screen.queryByRole('button', { name: 'Riscrivi' })).toBeNull()
    expect(screen.queryByText(/Non aggiunge numeri/)).toBeNull()
  })

  test('the text being written is shown but never announced; the final one is', async () => {
    renderPanel({
      suggestion: toSuggestion({ status: 'running', after: 'Un modulo Ex' }),
    })
    expect(screen.getByText('Un modulo Ex')).toBeDefined()
    expect(liveRegionText()).not.toContain('Un modulo Ex')
    cleanup()

    renderPanel({ suggestion: toSuggestion() })

    await waitFor(() => {
      expect(liveRegionText()).toContain(AFTER)
    })
  })
})

describe('deciding', () => {
  test('accepting puts the proposal in the field', async () => {
    const props = renderPanel({ suggestion: toSuggestion() })

    fireEvent.click(screen.getByRole('button', { name: 'Accetta' }))

    await waitFor(() => {
      expect(props.onApply).toHaveBeenCalledWith(AFTER)
    })
    expect(props.commands.accept).toHaveBeenCalledWith(SUGGESTION_ID)
  })

  test('a proposal for a text that changed since cannot be accepted', () => {
    renderPanel({
      suggestion: toSuggestion(),
      currentText: 'Un altro testo scritto nel frattempo.',
    })

    expect(
      screen.getByText(/il testo è cambiato dopo la proposta/i),
    ).toBeDefined()
    expect(isDisabled(screen.getByRole('button', { name: 'Accetta' }))).toBe(
      true,
    )
  })

  test('rejecting asks why and sends the reason', async () => {
    const props = renderPanel({ suggestion: toSuggestion() })

    fireEvent.click(screen.getByRole('button', { name: 'Rifiuta' }))
    const confirm = screen.getByRole('button', { name: 'Conferma il rifiuto' })
    expect(isDisabled(confirm)).toBe(true)
    fireEvent.change(screen.getByLabelText('Perché la rifiuti?'), {
      target: { value: 'Troppo formale' },
    })
    fireEvent.click(confirm)

    await waitFor(() => {
      expect(props.commands.reject).toHaveBeenCalledWith(
        SUGGESTION_ID,
        'Troppo formale',
      )
    })
    expect(props.onApply).not.toHaveBeenCalled()
  })

  test('regenerating asks again with the same mode', async () => {
    const props = renderPanel({ suggestion: toSuggestion({ mode: 'shorten' }) })

    fireEvent.click(screen.getByRole('button', { name: 'Rigenera' }))

    await waitFor(() => {
      expect(props.commands.start).toHaveBeenCalledWith('shorten')
    })
  })

  test('cancelling a run that is going stops it', async () => {
    const props = renderPanel({
      suggestion: toSuggestion({ status: 'running', after: '' }),
    })

    fireEvent.click(screen.getByRole('button', { name: 'Annulla' }))

    await waitFor(() => {
      expect(props.commands.cancel).toHaveBeenCalledWith(SUGGESTION_ID)
    })
  })
})

describe('after the decision', () => {
  test('an accepted proposal can be taken back, which restores the old text', async () => {
    const props = renderPanel({
      suggestion: toSuggestion({ status: 'accepted' }),
      currentText: AFTER,
    })

    fireEvent.click(
      screen.getByRole('button', { name: 'Annulla l’accettazione' }),
    )

    await waitFor(() => {
      expect(props.onApply).toHaveBeenCalledWith(BEFORE)
    })
  })

  test('an accepted translation reminds that it is still to review', () => {
    renderPanel({
      suggestion: toSuggestion({ status: 'accepted', mode: 'translate' }),
      currentText: AFTER,
    })

    expect(screen.getByText(/da rivedere/)).toBeDefined()
  })

  test('a rejected proposal keeps the reason', () => {
    renderPanel({
      suggestion: toSuggestion({
        status: 'rejected',
        rejectReason: 'Troppo formale',
      }),
    })

    expect(screen.getByText('Rifiutata: Troppo formale')).toBeDefined()
  })

  test('a failed run says why and can be retried', async () => {
    const props = renderPanel({
      suggestion: toSuggestion({
        status: 'failed',
        after: '',
        failure: { kind: 'output-refused', reason: 'invented-number' },
      }),
    })

    expect(screen.getByText(/aggiungeva un numero/)).toBeDefined()
    fireEvent.click(screen.getByRole('button', { name: 'Riprova' }))

    await waitFor(() => {
      expect(props.commands.retry).toHaveBeenCalledWith(SUGGESTION_ID)
    })
  })

  test('a text accepted in a tab that closed before it was applied can be applied later', () => {
    const props = renderPanel({
      suggestion: toSuggestion({ status: 'accepted' }),
      currentText: BEFORE,
    })

    expect(
      screen.getByText('Accettata, ma non ancora nel testo.'),
    ).toBeDefined()
    expect(
      isDisabled(
        screen.getByRole('button', { name: 'Annulla l’accettazione' }),
      ),
    ).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Metti nel testo' }))

    expect(props.onApply).toHaveBeenCalledWith(AFTER)
  })
})

describe('where focus goes after a decision', () => {
  test('a refused decision is said aloud and focus goes to a button that stays', async () => {
    renderPanel({
      suggestion: toSuggestion(),
      commands: toCommands({
        accept: vi.fn(() =>
          Promise.resolve({ kind: 'refused', reason: 'stale' } as const),
        ),
      }),
    })

    const accept = screen.getByRole('button', { name: 'Accetta' })
    accept.focus()
    fireEvent.click(accept)

    await waitFor(() => {
      expect(liveRegionText()).toContain('Il testo è cambiato')
    })
    // The proposal stays, and with it the button pressed.
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Accetta' }),
    )
  })

  test('once a decision takes the proposal away, focus goes to the first request', async () => {
    const onApply = vi.fn()
    const props: AiAssistPanelProps = {
      modes: ['rewrite', 'shorten'],
      status: STATUS,
      hasLoadFailed: false,
      suggestion: toSuggestion(),
      currentText: BEFORE,
      commands: toCommands(),
      onApply,
    }
    const { rerender } = render(<AiAssistPanel {...props} />)
    fireEvent.click(screen.getByRole('button', { name: 'Accetta' }))
    await waitFor(() => {
      expect(onApply).toHaveBeenCalled()
    })
    rerender(
      <AiAssistPanel
        {...props}
        suggestion={toSuggestion({ status: 'accepted' })}
      />,
    )

    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Riscrivi' }),
    )
  })
})
