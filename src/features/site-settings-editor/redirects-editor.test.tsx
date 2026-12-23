// @vitest-environment happy-dom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import { useState } from 'react'
import { afterEach, expect, test, vi } from 'vitest'

import type { SiteRedirect } from '../../entities/site-settings/site-settings-draft'
import { runWithoutWebAnimations } from '../../shared/happy-dom/run-without-web-animations.fixture'
import { RedirectsEditor } from './redirects-editor'

afterEach(cleanup)
runWithoutWebAnimations()

const ROW: SiteRedirect = { from: '/vecchio', to: '/nuovo', status: 301 }

/** The editor with the typed address held, as the screen holds it. */
function Redirects({
  redirects,
  maxRedirects,
  onChange,
}: {
  redirects: SiteRedirect[]
  maxRedirects: number
  onChange: (redirects: SiteRedirect[]) => void
}) {
  const [added, setAdded] = useState<SiteRedirect>({
    from: '',
    to: '',
    status: 301,
  })
  return (
    <RedirectsEditor
      redirects={redirects}
      added={added}
      limits={{ redirects: maxRedirects, redirectAddress: 300 }}
      onAddedChange={setAdded}
      onChange={onChange}
    />
  )
}

function renderRedirects(redirects: SiteRedirect[], maxRedirects = 3) {
  const onChange = vi.fn()
  render(<Redirects {...{ redirects, maxRedirects, onChange }} />)
  return onChange
}

const addButton = () => screen.getByRole('button', { name: 'Aggiungi' })

const isAddDisabled = () =>
  addButton().getAttribute('aria-disabled') === 'true' ||
  addButton().hasAttribute('disabled')

function type(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

const openRow = (from: string) => {
  fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${from}`) }))
}

test('the built-in moves are listed before the owner’s', () => {
  renderRedirects([ROW])

  expect(screen.getByText('/projects/:slug')).toBeDefined()
  expect(screen.getByText('/#projects')).toBeDefined()
  expect(screen.getByRole('button', { name: /^\/vecchio/ })).toBeDefined()
})

test('a filled address is added as a redirect, and the form empties', () => {
  const onChange = renderRedirects([ROW])
  expect(isAddDisabled()).toBe(true)

  type('Vecchio indirizzo', '/a')
  type('Nuovo indirizzo', '/b')
  fireEvent.click(addButton())

  expect(onChange).toHaveBeenCalledWith([
    ROW,
    { from: '/a', to: '/b', status: 301 },
  ])
  expect(
    screen.getByLabelText<HTMLInputElement>('Vecchio indirizzo').value,
  ).toBe('')
})

test('editing the old address changes only that row', () => {
  const other = { from: '/a', to: '/b', status: 302 } as const
  const onChange = renderRedirects([ROW, other])

  openRow('/vecchio')
  fireEvent.change(
    within(screen.getByRole('dialog')).getByLabelText('Vecchio indirizzo'),
    { target: { value: '/cambiato' } },
  )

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

test('below the limit a filled address can be added', () => {
  renderRedirects([ROW], 2)

  type('Vecchio indirizzo', '/a')
  type('Nuovo indirizzo', '/b')

  expect(isAddDisabled()).toBe(false)
  expect(screen.queryByText(/Al massimo/)).toBeNull()
})
