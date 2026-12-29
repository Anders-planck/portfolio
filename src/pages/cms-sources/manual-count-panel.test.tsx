// @vitest-environment happy-dom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { ManualCountPanel } from './manual-count-panel'
import { SOURCES_OVERVIEW } from './sources.fixture'

afterEach(cleanup)

type RecordManualCount = Parameters<
  typeof ManualCountPanel
>[0]['onRecordManualCount']

const ROW = SOURCES_OVERVIEW.metrics.find(
  ({ key }) => key === 'leco-test-files',
)

function renderPanel(onRecordManualCount: RecordManualCount) {
  const onClose = vi.fn()
  if (ROW === undefined) {
    throw new Error('the fixture has no manual source')
  }
  render(
    <ManualCountPanel
      row={ROW}
      onClose={onClose}
      onRecordManualCount={onRecordManualCount}
    />,
  )
  return { onClose }
}

function typeCount(text: string) {
  const input = screen.getByRole('spinbutton', { name: /Valore contato/ })
  fireEvent.change(input, { target: { value: text } })
  fireEvent.blur(input)
}

test('a count is recorded with its evidence and the panel closes', async () => {
  const onRecordManualCount = vi.fn<RecordManualCount>(() =>
    Promise.resolve({ kind: 'recorded' }),
  )
  const { onClose } = renderPanel(onRecordManualCount)

  typeCount('750')
  fireEvent.change(screen.getByRole('textbox', { name: /Prova/ }), {
    target: { value: 'Conteggio a mano' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Registra conteggio' }))

  await waitFor(() => {
    expect(onClose).toHaveBeenCalled()
  })
  expect(onRecordManualCount).toHaveBeenCalledWith(
    expect.objectContaining({
      key: 'leco-test-files',
      value: 750,
      evidence: 'Conteggio a mano',
    }),
  )
})

test('a refused count shows why and keeps the panel open', async () => {
  const onRecordManualCount = vi.fn<RecordManualCount>(() =>
    Promise.resolve({
      kind: 'rejected',
      problems: [{ kind: 'missing-evidence' }],
    }),
  )
  const { onClose } = renderPanel(onRecordManualCount)

  typeCount('750')
  fireEvent.click(screen.getByRole('button', { name: 'Registra conteggio' }))

  expect(await screen.findByText('Scrivi come l’hai contato.')).toBeDefined()
  expect(onClose).not.toHaveBeenCalled()
})

test('an empty count is refused before it is sent', async () => {
  const onRecordManualCount = vi.fn<RecordManualCount>()
  renderPanel(onRecordManualCount)

  fireEvent.click(screen.getByRole('button', { name: 'Registra conteggio' }))

  expect(
    await screen.findByText('Serve un numero intero, zero o più.'),
  ).toBeDefined()
  expect(onRecordManualCount).not.toHaveBeenCalled()
})

test('a lost connection says the count was not saved', async () => {
  const onRecordManualCount = vi.fn<RecordManualCount>(() =>
    Promise.reject(new Error('connection lost')),
  )
  renderPanel(onRecordManualCount)

  typeCount('750')
  fireEvent.click(screen.getByRole('button', { name: 'Registra conteggio' }))

  expect(
    await screen.findByText('Conteggio non salvato. Riprova.'),
  ).toBeDefined()
})

test('cancel closes the panel without recording', () => {
  const onRecordManualCount = vi.fn<RecordManualCount>()
  const { onClose } = renderPanel(onRecordManualCount)

  fireEvent.click(screen.getByRole('button', { name: 'Annulla' }))

  expect(onClose).toHaveBeenCalled()
  expect(onRecordManualCount).not.toHaveBeenCalled()
})

test('what was typed is reported, and «Scarta» after Annulla gives it up', async () => {
  if (ROW === undefined) {
    throw new Error('the fixture has no manual source')
  }
  const onKeepCount = vi.fn()
  render(
    <ManualCountPanel
      row={ROW}
      keptCount={{ value: 3, countedOn: '2026-11-23', evidence: 'Elenco' }}
      onKeepCount={onKeepCount}
      onClose={vi.fn()}
      onRecordManualCount={vi.fn()}
    />,
  )
  const evidence = screen.getByRole<HTMLTextAreaElement>('textbox', {
    name: /Prova/,
  })
  expect(evidence.value).toBe('Elenco')

  fireEvent.change(evidence, { target: { value: 'Elenco nuovo' } })
  expect(onKeepCount).toHaveBeenLastCalledWith(
    expect.objectContaining({ value: 3, evidence: 'Elenco nuovo' }),
  )
  fireEvent.click(screen.getByRole('button', { name: 'Annulla' }))
  fireEvent.click(
    await screen.findByRole('button', { name: 'Scarta il conteggio' }),
  )

  expect(onKeepCount).toHaveBeenLastCalledWith(undefined)
})

test('the count the figure comes from is shown in full', () => {
  renderPanel(vi.fn())

  expect(screen.getByText('Ultima prova')).toBeDefined()
  expect(screen.getByText(ROW?.evidence ?? '')).toBeDefined()
})

test('the count is titled with what it counts', () => {
  renderPanel(vi.fn())

  expect(
    screen.getByRole('heading', { name: '750+ file di test' }),
  ).toBeDefined()
})
