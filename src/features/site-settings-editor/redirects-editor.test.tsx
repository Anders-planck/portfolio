// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import type { SiteRedirect } from '../../entities/site-settings/site-settings-draft'
import { runWithoutWebAnimations } from '../../shared/happy-dom/run-without-web-animations.fixture'
import { RedirectsEditor } from './redirects-editor'

afterEach(cleanup)
runWithoutWebAnimations()

const ROW: SiteRedirect = { from: '/vecchio', to: '/nuovo', status: 301 }

function renderRedirects(redirects: SiteRedirect[], maxRedirects = 3) {
  const onChange = vi.fn()
  render(
    <RedirectsEditor
      redirects={redirects}
      limits={{ redirects: maxRedirects, redirectAddress: 300 }}
      onChange={onChange}
    />,
  )
  return onChange
}

const isAddDisabled = () =>
  screen
    .getByRole('button', { name: 'Aggiungi un indirizzo' })
    .getAttribute('aria-disabled') === 'true'

const openRow = (from: string) => {
  fireEvent.click(screen.getByRole('button', { name: from }))
}

test('the built-in moves are listed before the owner’s', () => {
  renderRedirects([ROW])

  expect(screen.getByText('/projects/:slug')).toBeDefined()
  expect(screen.getByText('/#projects')).toBeDefined()
  expect(screen.getByRole('button', { name: '/vecchio' })).toBeDefined()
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

  openRow('/vecchio')
  fireEvent.change(screen.getByLabelText('Vecchio indirizzo'), {
    target: { value: '/cambiato' },
  })

  expect(onChange).toHaveBeenCalledWith([{ ...ROW, from: '/cambiato' }, other])
})

test('removing a redirect drops its row', () => {
  const other = { from: '/a', to: '/b', status: 302 } as const
  const onChange = renderRedirects([ROW, other])

  openRow('/vecchio')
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
