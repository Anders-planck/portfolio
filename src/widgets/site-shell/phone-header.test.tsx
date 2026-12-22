// @vitest-environment happy-dom
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { PhoneHeader } from './phone-header'

afterEach(cleanup)

test('the menu lists the sections, the current one marked, and no CV without one', async () => {
  renderAtPath(
    <PhoneHeader
      sections={[
        { href: '/lavori', label: 'Lavori', isCurrent: true },
        { href: '/note', label: 'Note', isCurrent: false },
      ]}
      cvLink={null}
    />,
    '/lavori',
  )
  fireEvent.click(await screen.findByRole('button', { name: 'Apri il menu' }))
  expect(screen.getByRole('button', { name: 'Chiudi il menu' })).toBeDefined()
  const rows = screen
    .getAllByRole('menuitem', { hidden: true })
    .filter((row) => row.getAttribute('href')?.startsWith('/') === true)
  expect(rows.map((row) => row.getAttribute('aria-current'))).toEqual([
    'page',
    null,
  ])
})

test('with a CV the menu ends on its link', async () => {
  renderAtPath(
    <PhoneHeader
      sections={[]}
      cvLink={{ href: 'https://media.example.com/cv.pdf', label: 'CV · PDF' }}
    />,
    '/',
  )
  fireEvent.click(await screen.findByRole('button', { name: 'Apri il menu' }))
  expect(
    screen
      .getByRole('menuitem', { name: 'CV · PDF', hidden: true })
      .getAttribute('href'),
  ).toBe('https://media.example.com/cv.pdf')
})
