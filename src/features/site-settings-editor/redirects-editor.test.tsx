// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import type { SiteRedirect } from '../../entities/site-settings/site-settings-draft'
import { RedirectsEditor } from './redirects-editor'

afterEach(cleanup)

const ROW: SiteRedirect = { from: '/vecchio', to: '/nuovo', status: 301 }

function renderRedirects(redirects: SiteRedirect[], maxRedirects = 3) {
  const onChange = vi.fn()
  render(
    <RedirectsEditor
      redirects={redirects}
      maxRedirects={maxRedirects}
      onChange={onChange}
    />,
  )
  return onChange
}

const isAddDisabled = () =>
  screen
    .getByRole('button', { name: 'Aggiungi un indirizzo' })
    .getAttribute('aria-disabled') === 'true'

test('with no redirects it says so', () => {
  renderRedirects([])

  expect(screen.getByText('Nessun indirizzo cambiato.')).toBeDefined()
})

test('adding a redirect appends a blank permanent one', () => {
  const onChange = renderRedirects([ROW])

  fireEvent.click(screen.getByRole('button', { name: 'Aggiungi un indirizzo' }))

  expect(onChange).toHaveBeenCalledWith([
    ROW,
    { from: '', to: '', status: 301 },
  ])
})

test('editing the old address changes only that row', () => {
  const other = { from: '/a', to: '/b', status: 302 } as const
  const onChange = renderRedirects([ROW, other])

  fireEvent.change(
    screen.getAllByLabelText('Vecchio indirizzo')[0] as Element,
    {
      target: { value: '/cambiato' },
    },
  )

  expect(onChange).toHaveBeenCalledWith([{ ...ROW, from: '/cambiato' }, other])
})

test('removing a redirect drops its row', () => {
  const other = { from: '/a', to: '/b', status: 302 } as const
  const onChange = renderRedirects([ROW, other])

  fireEvent.click(
    screen.getByRole('button', {
      name: 'Togli il reindirizzamento di /vecchio',
    }),
  )

  expect(onChange).toHaveBeenCalledWith([other])
})

test('at the limit the add button is off and the limit is shown', () => {
  renderRedirects([ROW], 1)

  expect(isAddDisabled()).toBe(true)
  expect(screen.getByText('Al massimo 1 indirizzi.')).toBeDefined()
})

test('below the limit the add button is on', () => {
  renderRedirects([ROW], 2)

  expect(isAddDisabled()).toBe(false)
  expect(screen.queryByText(/Al massimo/)).toBeNull()
})
