// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { toLocalDateTime } from '../../features/publish-draft/schedule-field'
import { toScheduledAtFromDateTime } from '../../features/publish-note/to-scheduled-at-from-date-time'
import { setNetwork } from '../../shared/happy-dom/set-network.fixture'
import { PublishForm } from './publish-form'

afterEach(() => {
  cleanup()
  setNetwork(true)
  vi.unstubAllEnvs()
  vi.useRealTimers()
})

function isOff(button: HTMLElement) {
  return (
    button.hasAttribute('disabled') ||
    button.getAttribute('aria-disabled') === 'true'
  )
}

test('publishing now sends the note written', () => {
  const onPublish = vi.fn(() => Promise.resolve())
  render(<PublishForm selectedCount={2} onPublish={onPublish} />)

  fireEvent.change(screen.getByLabelText(/Nota della pubblicazione/), {
    target: { value: 'Rivisto il profilo' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Pubblica ora' }))

  expect(onPublish).toHaveBeenCalledWith({ note: 'Rivisto il profilo' })
})

test('with no document chosen nothing can be sent and it says so', () => {
  render(<PublishForm selectedCount={0} onPublish={vi.fn()} />)

  expect(isOff(screen.getByRole('button', { name: 'Pubblica ora' }))).toBe(true)
  expect(isOff(screen.getByRole('button', { name: 'Programma' }))).toBe(true)
  expect(screen.getByText('Scegli almeno un documento.')).toBeDefined()
})

test('while one request runs neither button can be pressed again', () => {
  const onPublish = vi.fn(() => new Promise<void>(() => undefined))
  render(<PublishForm selectedCount={1} onPublish={onPublish} />)
  fireEvent.change(screen.getByLabelText('Programma per'), {
    target: { value: '2999-05-04T10:30' },
  })

  fireEvent.click(screen.getByRole('button', { name: /Pubblica ora/ }))
  fireEvent.click(screen.getByRole('button', { name: /Programma/ }))

  expect(onPublish).toHaveBeenCalledOnce()
})

test('a future time is sent as the instant typed', () => {
  const onPublish = vi.fn(() => Promise.resolve())
  render(<PublishForm selectedCount={1} onPublish={onPublish} />)

  fireEvent.change(screen.getByLabelText('Programma per'), {
    target: { value: '2999-05-04T10:30' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Programma' }))

  expect(onPublish).toHaveBeenCalledWith({
    note: '',
    scheduledAt: new Date('2999-05-04T10:30').getTime(),
  })
})

test('a past time is refused', async () => {
  const onPublish = vi.fn(() => Promise.resolve())
  render(<PublishForm selectedCount={1} onPublish={onPublish} />)

  fireEvent.change(screen.getByLabelText('Programma per'), {
    target: { value: '2001-05-04T10:30' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Programma' }))

  expect(onPublish).not.toHaveBeenCalled()
  expect(await screen.findByText('Scegli una data futura.')).toBeDefined()
})

test('a time that passed while the form was open is not published', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2999-05-04T10:00'))
  const onPublish = vi.fn(() => Promise.resolve())
  render(<PublishForm selectedCount={1} onPublish={onPublish} />)
  fireEvent.change(screen.getByLabelText('Programma per'), {
    target: { value: '2999-05-04T10:30' },
  })

  vi.setSystemTime(new Date('2999-05-04T10:31'))
  fireEvent.click(screen.getByRole('button', { name: 'Programma' }))

  expect(onPublish).not.toHaveBeenCalled()
  expect(await screen.findByText('Scegli una data futura.')).toBeDefined()
})

test('scheduling waits for a future time', async () => {
  const onPublish = vi.fn(() => Promise.resolve())
  render(<PublishForm selectedCount={1} onPublish={onPublish} />)

  fireEvent.click(screen.getByRole('button', { name: 'Programma' }))

  expect(onPublish).not.toHaveBeenCalled()
  expect(await screen.findByText('Scegli una data futura.')).toBeDefined()
})

const toInstant = (value: string) => {
  const scheduled = toScheduledAtFromDateTime(value, 0)
  return scheduled.kind === 'future' ? scheduled.scheduledAt : Number.NaN
}

// 28 March and 31 October 2027 are when the clocks change in Italy.
test.each([
  ['UTC', '2027-03-28T02:30', '2027-03-28T02:30:00.000Z'],
  ['UTC', '2027-10-31T02:30', '2027-10-31T02:30:00.000Z'],
  ['Europe/Rome', '2027-01-15T09:00', '2027-01-15T08:00:00.000Z'],
  ['Europe/Rome', '2027-03-28T01:30', '2027-03-28T00:30:00.000Z'],
  ['Europe/Rome', '2027-03-28T03:30', '2027-03-28T01:30:00.000Z'],
  // Said twice that night: the first of the two.
  ['Europe/Rome', '2027-10-31T02:30', '2027-10-31T00:30:00.000Z'],
])('in %s the time typed %s is stored and said back', (zone, typed, stored) => {
  vi.stubEnv('TZ', zone)

  expect(new Date(toInstant(typed)).toISOString()).toBe(stored)
  expect(toLocalDateTime(toInstant(typed))).toBe(typed)
})

test('a time the spring change skips is moved past it', () => {
  vi.stubEnv('TZ', 'Europe/Rome')

  expect(toLocalDateTime(toInstant('2027-03-28T02:30'))).toBe(
    '2027-03-28T03:30',
  )
})

test('without the network nothing is published now, and it says why', () => {
  render(<PublishForm selectedCount={2} onPublish={vi.fn()} />)

  setNetwork(false)

  expect(isOff(screen.getByRole('button', { name: 'Pubblica ora' }))).toBe(true)
  expect(
    screen.getByText(
      'Senza rete non si pubblica e non si chiudono gli accessi: riprova quando torna.',
    ),
  ).toBeDefined()
})

test('without the network nothing is scheduled', () => {
  render(<PublishForm selectedCount={2} onPublish={vi.fn()} />)

  setNetwork(false)

  expect(isOff(screen.getByRole('button', { name: 'Programma' }))).toBe(true)
})
