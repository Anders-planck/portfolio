// @vitest-environment happy-dom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { setNetwork } from '../../shared/happy-dom/set-network.fixture'
import { PublishNoteControls } from './publish-note-controls'
import { useNotePublishing } from './use-note-publishing'

const publish = vi.hoisted(() => vi.fn())
vi.mock('convex/react', () => ({ useMutation: () => publish }))

beforeEach(() => {
  publish.mockReset()
})
afterEach(() => {
  cleanup()
  setNetwork(true)
})

// A retry after a lost answer re-renders twice; the full suite runs files in
// parallel, so give it longer than the one-second default.
const BUSY_SUITE_WAIT = { timeout: 5000 }

function Controls({
  isDisabled,
  scheduledAt,
  pausedIn = null,
}: {
  isDisabled: boolean
  scheduledAt: number | null
  pausedIn?: 'it' | null
}) {
  return (
    <PublishNoteControls
      noteKey="note-a"
      publishing={useNotePublishing('note-a')}
      revision={4}
      isDisabled={isDisabled}
      pausedIn={pausedIn}
      scheduledAt={scheduledAt}
      findings={[]}
    />
  )
}

function renderControls(isDisabled = false, scheduledAt: number | null = null) {
  render(<Controls isDisabled={isDisabled} scheduledAt={scheduledAt} />)
}

test('publishing now sends the note at the reviewed revision', async () => {
  publish.mockResolvedValue({
    status: 'published',
    releaseId: 'r1',
    findings: [],
  })
  renderControls()

  fireEvent.click(screen.getByRole('button', { name: 'Pubblica ora' }))

  expect(
    await screen.findByText('Pubblicato: il sito mostra la bozza.'),
  ).toBeDefined()
  expect(publish).toHaveBeenCalledWith(
    expect.objectContaining({
      selection: [{ collection: 'note', key: 'note-a', revision: 4 }],
      note: '',
    }),
  )
})

test('a publish whose answer was lost is sent again with the same request id', async () => {
  publish.mockRejectedValueOnce(new Error('network'))
  publish.mockResolvedValueOnce({
    status: 'published',
    releaseId: 'r1',
    findings: [],
  })
  renderControls()
  const button = screen.getByRole('button', { name: 'Pubblica ora' })

  fireEvent.click(button)
  expect(
    await screen.findByText(
      'Pubblicazione non confermata: riprova.',
      {},
      BUSY_SUITE_WAIT,
    ),
  ).toBeDefined()
  // The button ignores clicks while its first action is still settling.
  await waitFor(() => {
    expect(button.getAttribute('aria-busy')).toBeNull()
  }, BUSY_SUITE_WAIT)
  fireEvent.click(button)

  await waitFor(() => {
    expect(publish).toHaveBeenCalledTimes(2)
  }, BUSY_SUITE_WAIT)
  const [[first], [second]] = publish.mock.calls as [
    [{ requestId: string }],
    [{ requestId: string }],
  ]
  expect(second.requestId).toBe(first.requestId)
})

test('scheduling waits for a future time, and nothing publishes while unsaved', () => {
  renderControls(true)

  expect(
    screen
      .getByRole('button', { name: 'Pubblica ora' })
      .hasAttribute('disabled') ||
      screen
        .getByRole('button', { name: 'Pubblica ora' })
        .getAttribute('aria-disabled') === 'true',
  ).toBe(true)
  const schedule = screen.getByRole('button', { name: 'Programma' })
  expect(
    schedule.hasAttribute('disabled') ||
      schedule.getAttribute('aria-disabled') === 'true',
  ).toBe(true)
})

test('a time that has passed by the press is refused, not sent', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2027-01-01T09:00'))
  renderControls()
  fireEvent.change(screen.getByLabelText('Giorno e ora'), {
    target: { value: '2027-01-01T10:00' },
  })
  vi.setSystemTime(new Date('2027-01-01T11:00'))

  fireEvent.click(screen.getByRole('button', { name: 'Programma' }))

  expect(await screen.findByText('Scegli una data futura.')).toBeDefined()
  expect(publish).not.toHaveBeenCalled()
  vi.useRealTimers()
})

test('a future time is sent as the instant to publish at', async () => {
  publish.mockResolvedValue({
    status: 'scheduled',
    releaseId: 'r1',
    findings: [],
  })
  renderControls()
  fireEvent.change(screen.getByLabelText('Giorno e ora'), {
    target: { value: '2099-01-01T10:00' },
  })

  fireEvent.click(screen.getByRole('button', { name: 'Programma' }))

  await waitFor(() => {
    expect(publish).toHaveBeenCalledWith(
      expect.objectContaining({
        scheduledAt: new Date('2099-01-01T10:00').getTime(),
      }),
    )
  })
})

test('scheduling with no time picked asks for one, and sends nothing', async () => {
  renderControls()

  fireEvent.click(screen.getByRole('button', { name: 'Programma' }))

  expect(await screen.findByText('Scegli una data futura.')).toBeDefined()
  expect(publish).not.toHaveBeenCalled()
})

test('a time the server finds past says to pick a future date', async () => {
  publish.mockResolvedValue({ status: 'past' })
  renderControls()

  fireEvent.click(screen.getByRole('button', { name: 'Pubblica ora' }))

  expect(await screen.findByText('Scegli una data futura.')).toBeDefined()
})

test.each([
  ['Pubblica ora', 'Programma'],
  ['Programma', 'Pubblica ora'],
])('while «%s» runs, «%s» waits', async (pressed, other) => {
  let answer: (value: unknown) => void = () => undefined
  publish.mockReturnValue(
    new Promise((resolve) => {
      answer = resolve
    }),
  )
  renderControls()
  fireEvent.change(screen.getByLabelText('Giorno e ora'), {
    target: { value: '2099-01-01T10:00' },
  })

  // A double click, then the other button.
  fireEvent.click(screen.getByRole('button', { name: pressed }), { detail: 1 })
  fireEvent.click(screen.getByRole('button', { name: pressed }), { detail: 2 })
  fireEvent.click(screen.getByRole('button', { name: other }))

  await waitFor(() => {
    const button = screen.getByRole('button', { name: other })
    expect(
      button.hasAttribute('disabled') ||
        button.getAttribute('aria-disabled') === 'true',
    ).toBe(true)
  }, BUSY_SUITE_WAIT)
  expect(publish).toHaveBeenCalledOnce()
  // Ends it: what is publishing is shared by every screen.
  await act(async () => {
    answer({ status: 'published', releaseId: 'r1', findings: [] })
    await Promise.resolve()
  })
})

test('a scheduled note says when it goes online, and its schedule can be cancelled', async () => {
  publish.mockResolvedValue({ kind: 'cancelled' })
  renderControls(false, new Date(2027, 0, 2, 9, 0).getTime())

  expect(
    screen.getByRole('heading', { name: 'Pubblicazione programmata' }),
  ).toBeDefined()
  expect(
    screen.getByText(
      'Andrà online il 2 gennaio 2027 alle 09:00, con quello che c’è adesso nella bozza.',
    ),
  ).toBeDefined()
  // «Pubblica ora» stays beside it; the schedule form does not.
  expect(screen.getByRole('button', { name: 'Pubblica ora' })).toBeDefined()
  expect(screen.queryByRole('button', { name: 'Programma' })).toBeNull()
  fireEvent.click(
    screen.getByRole('button', { name: 'Annulla la programmazione' }),
  )

  await waitFor(() => {
    expect(publish).toHaveBeenCalledWith({ key: 'note-a' })
  })
})

test('a cancel that fails says to try again', async () => {
  publish.mockRejectedValue(new Error('offline'))
  renderControls(false, new Date(2027, 0, 2, 9, 0).getTime())

  fireEvent.click(
    screen.getByRole('button', { name: 'Annulla la programmazione' }),
  )

  const lead = await screen.findByText('Annullamento non riuscito:')
  expect(lead.closest('[role="alert"]')?.textContent).toBe(
    'Annullamento non riuscito: riprova.',
  )
})

test('without the network the note is not published now, and it says why', () => {
  renderControls()

  setNetwork(false)
  fireEvent.click(screen.getByRole('button', { name: 'Pubblica ora' }))

  expect(publish).not.toHaveBeenCalled()
  expect(
    screen.getByText('Senza rete non si pubblica: riprova quando torna.'),
  ).toBeDefined()
})

test('without the network a note is not scheduled', () => {
  renderControls()
  fireEvent.change(screen.getByLabelText('Giorno e ora'), {
    target: { value: '2099-01-01T10:00' },
  })

  setNetwork(false)
  fireEvent.click(screen.getByRole('button', { name: 'Programma' }))

  expect(publish).not.toHaveBeenCalled()
})

test('without the network a schedule is not cancelled', () => {
  renderControls(false, new Date(2027, 0, 2, 9, 0).getTime())

  setNetwork(false)
  fireEvent.click(
    screen.getByRole('button', { name: 'Annulla la programmazione' }),
  )

  expect(publish).not.toHaveBeenCalled()
})

const PAUSED_IN_IT =
  'In IT c’è un testo in pausa: scegli quale tenere, poi pubblica.'

test('a text paused in another language says so under «Pubblica ora»', () => {
  render(<Controls isDisabled scheduledAt={null} pausedIn="it" />)

  expect(screen.getByText(PAUSED_IN_IT)).toBeDefined()
})

test('without the network the paused language gives way to the offline note', () => {
  setNetwork(false)
  render(<Controls isDisabled scheduledAt={null} pausedIn="it" />)

  expect(screen.queryByText(PAUSED_IN_IT)).toBeNull()
  expect(
    screen.getByText('Senza rete non si pubblica: riprova quando torna.'),
  ).toBeDefined()
})
