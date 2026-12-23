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

import { PublishNoteControls } from './publish-note-controls'
import { useNotePublishing } from './use-note-publishing'

const publish = vi.hoisted(() => vi.fn())
vi.mock('convex/react', () => ({ useMutation: () => publish }))

beforeEach(() => {
  publish.mockReset()
})
afterEach(cleanup)

// A retry after a lost answer re-renders twice; the full suite runs files in
// parallel, so give it longer than the one-second default.
const BUSY_SUITE_WAIT = { timeout: 5000 }

function Controls({ isDisabled }: { isDisabled: boolean }) {
  return (
    <PublishNoteControls
      publishing={useNotePublishing('note-a')}
      revision={4}
      isDisabled={isDisabled}
    />
  )
}

function renderControls(isDisabled = false) {
  render(<Controls isDisabled={isDisabled} />)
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
