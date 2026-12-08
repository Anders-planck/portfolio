// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import type { LocalizedSlug } from '../../entities/site-settings/site-settings-draft'
import { SlugsEditor } from './slugs-editor'

afterEach(cleanup)

const ROW: LocalizedSlug = {
  kind: 'project',
  key: 'bussola',
  locale: 'en',
  slug: 'compass',
}

function renderSlugs(slugs: LocalizedSlug[], maxSlugs = 3) {
  const onChange = vi.fn()
  render(<SlugsEditor slugs={slugs} maxSlugs={maxSlugs} onChange={onChange} />)
  return onChange
}

const isAddDisabled = () =>
  screen
    .getByRole('button', { name: 'Aggiungi un indirizzo per lingua' })
    .getAttribute('aria-disabled') === 'true'

test('with no rows it says so', () => {
  renderSlugs([])

  expect(screen.getByText('Nessun indirizzo per lingua.')).toBeDefined()
})

test('a row shows the document key and its address in the language', () => {
  renderSlugs([ROW])

  expect(screen.getByLabelText<HTMLInputElement>('Chiave · riga 1').value).toBe(
    'bussola',
  )
  expect(
    screen.getByLabelText<HTMLInputElement>('Indirizzo · riga 1').value,
  ).toBe('compass')
})

test('adding a row appends a blank English project one', () => {
  const onChange = renderSlugs([ROW])

  fireEvent.click(
    screen.getByRole('button', { name: 'Aggiungi un indirizzo per lingua' }),
  )

  expect(onChange).toHaveBeenCalledWith([
    ROW,
    { kind: 'project', key: '', locale: 'en', slug: '' },
  ])
})

test('editing an address changes only that row', () => {
  const other: LocalizedSlug = { ...ROW, key: 'altro', slug: 'other' }
  const onChange = renderSlugs([ROW, other])

  fireEvent.change(screen.getByLabelText('Indirizzo · riga 2'), {
    target: { value: 'another' },
  })

  expect(onChange).toHaveBeenCalledWith([ROW, { ...other, slug: 'another' }])
})

test('editing the key of a row changes only its key', () => {
  const onChange = renderSlugs([ROW])

  fireEvent.change(screen.getByLabelText('Chiave · riga 1'), {
    target: { value: 'nuova-chiave' },
  })

  expect(onChange).toHaveBeenCalledWith([{ ...ROW, key: 'nuova-chiave' }])
})

test('removing a row drops it', () => {
  const other: LocalizedSlug = { ...ROW, key: 'altro', slug: 'other' }
  const onChange = renderSlugs([ROW, other])

  fireEvent.click(screen.getByRole('button', { name: 'Togli la riga 1' }))

  expect(onChange).toHaveBeenCalledWith([other])
})

test('at the limit the add button is off and the limit is shown', () => {
  renderSlugs([ROW], 1)

  expect(isAddDisabled()).toBe(true)
  expect(screen.getByText('Al massimo 1 indirizzi.')).toBeDefined()
})

test('below the limit the add button is on', () => {
  renderSlugs([ROW], 2)

  expect(isAddDisabled()).toBe(false)
})
