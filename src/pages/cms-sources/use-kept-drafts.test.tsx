// @vitest-environment happy-dom
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import {
  closeTab,
  renderInLeaveGuard,
} from '../../entities/draft/leave-guard.fixture'
import { toTodayIsoDate } from './count-fields'
import { EMPTY_NEW_SOURCE_FORM } from './to-metric-definition-from-form'
import { useKeptDrafts } from './use-kept-drafts'

afterEach(cleanup)

/** Buttons standing for the panels that keep a count or a form. */
function Keeper() {
  const { keepCount, keepForm } = useKeptDrafts()
  const keep = {
    'Conta 760': () => {
      keepCount('leco', {
        value: 760,
        countedOn: toTodayIsoDate(),
        evidence: '',
      })
    },
    'Conta niente': () => {
      keepCount('leco', {
        value: null,
        countedOn: toTodayIsoDate(),
        evidence: '',
      })
    },
    'Scarta il conteggio': () => {
      keepCount('leco', undefined)
    },
    'Compila la fonte': () => {
      keepForm({ ...EMPTY_NEW_SOURCE_FORM, key: 'nuova' })
    },
  }
  return Object.entries(keep).map(([label, onClick]) => (
    <button key={label} type="button" onClick={onClick}>
      {label}
    </button>
  ))
}

async function press(label: string) {
  fireEvent.click(await screen.findByRole('button', { name: label }))
}

test('a typed count holds leaving back', async () => {
  renderInLeaveGuard(<Keeper />, '/cms/fonti')

  await press('Conta 760')

  expect(closeTab()).toBe(true)
})

test('a filled source holds leaving back', async () => {
  renderInLeaveGuard(<Keeper />, '/cms/fonti')

  await press('Compila la fonte')

  expect(closeTab()).toBe(true)
})

test('a count typed back to empty holds nothing', async () => {
  renderInLeaveGuard(<Keeper />, '/cms/fonti')
  await press('Conta 760')

  await press('Conta niente')

  expect(closeTab()).toBe(false)
})

test('a dropped count holds nothing', async () => {
  renderInLeaveGuard(<Keeper />, '/cms/fonti')
  await press('Conta 760')

  await press('Scarta il conteggio')

  expect(closeTab()).toBe(false)
})
