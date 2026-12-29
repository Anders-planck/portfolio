// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { CmsShellNotice } from '../../shared/ui/cms/cms-shell-notice'
import { CmsShell } from './cms-shell'

vi.mock('@tanstack/react-router', () => ({
  useLocation: () => ({ pathname: '/cms/profilo' }),
  useRouter: () => null,
}))
vi.mock('@convex-dev/auth/react', () => ({
  useAuthActions: () => ({ signOut: vi.fn() }),
}))

const COUNTS = { projectCount: 3, noteCount: 0, pendingCount: 2 }

afterEach(cleanup)

test('the shell groups the CMS in Contenuti, Sito and Qualità around the screen', () => {
  render(
    <CmsShell counts={COUNTS} ownerName="Anders-planck">
      <p>Schermata</p>
    </CmsShell>,
  )

  for (const group of ['Contenuti', 'Sito', 'Qualità']) {
    expect(screen.getByText(group)).toBeDefined()
  }
  expect(screen.getByRole('main').textContent).toContain('Schermata')
  expect(screen.getByRole('button', { name: 'Esci' })).toBeDefined()
})

test('the current screen is the selected item', () => {
  render(
    <CmsShell counts={COUNTS} ownerName="Anders-planck">
      <p>Schermata</p>
    </CmsShell>,
  )

  expect(
    screen.getByRole('link', { name: 'Profilo' }).getAttribute('aria-current'),
  ).toBe('page')
  expect(
    screen
      .getByRole('link', { name: 'Panoramica' })
      .getAttribute('aria-current'),
  ).toBeNull()
})

test('the Sito group holds Pagine e capitoli and Scena 3D', () => {
  render(
    <CmsShell counts={COUNTS} ownerName="Anders-planck">
      <p>Schermata</p>
    </CmsShell>,
  )

  expect(
    screen
      .getByRole('link', { name: 'Pagine e capitoli' })
      .getAttribute('href'),
  ).toBe('/cms/pagine')
  expect(
    screen.getByRole('link', { name: 'Scena 3D' }).getAttribute('href'),
  ).toBe('/cms/scena')
})

test('the drafts notice says how many wait and leads to Pubblica', () => {
  render(
    <CmsShell counts={COUNTS} ownerName="Anders-planck">
      <p>Schermata</p>
    </CmsShell>,
  )

  expect(screen.getByText('2 modifiche in bozza.')).toBeDefined()
  expect(
    screen
      .getByRole('link', { name: 'Rivedi e pubblica' })
      .getAttribute('href'),
  ).toBe('/cms/pubblica')
})

test('a menu item carries its count as a description, not in its name', () => {
  render(
    <CmsShell counts={COUNTS} ownerName="Anders-planck">
      <p>Schermata</p>
    </CmsShell>,
  )

  const projects = screen.getByRole('link', { name: 'Progetti' })
  const countId = projects.getAttribute('aria-describedby') ?? ''
  expect(document.getElementById(countId)?.textContent).toBe('3')
})

test('a screen’s own notice takes the place of the drafts notice', () => {
  const show = (hasOwnNotice: boolean) => (
    <CmsShell counts={COUNTS} ownerName="Anders-planck">
      {hasOwnNotice && <CmsShellNotice>Due blocchi fermano.</CmsShellNotice>}
      <p>Schermata</p>
    </CmsShell>
  )
  const { rerender } = render(show(true))

  expect(screen.getByRole('main').textContent).toContain('Due blocchi fermano.')
  expect(screen.queryByText(/2 modifiche in bozza/)).toBeNull()

  rerender(show(false))

  expect(screen.getByText(/2 modifiche in bozza/)).toBeDefined()
})
