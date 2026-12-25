// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { CmsList, CmsRow } from './cms-list'
import { CmsStatus } from './cms-status'

afterEach(cleanup)

test('a row links to its page and says its state', () => {
  render(
    <CmsList label="Bozze">
      <CmsRow
        href="/cms/note/a"
        title="Una nota"
        end={<CmsStatus tone="ok" label="Nuovo" />}
      />
    </CmsList>,
  )

  expect(
    screen.getByRole('link', { name: /Una nota/ }).getAttribute('href'),
  ).toBe('/cms/note/a')
  expect(screen.getByRole('list', { name: 'Bozze' })).toBeDefined()
  expect(screen.getByText('Nuovo')).toBeDefined()
})

test('a row with an action is a button that says it is open', () => {
  const onClick = vi.fn()
  render(
    <CmsList>
      <CmsRow title="Scheda" onClick={onClick} isSelected />
    </CmsList>,
  )

  const row = screen.getByRole('button', { name: 'Scheda' })
  fireEvent.click(row)

  expect(onClick).toHaveBeenCalledOnce()
  expect(row.getAttribute('aria-current')).toBe('true')
})

test('a row with nothing to close it keeps no room on the right', () => {
  render(
    <CmsList>
      <CmsRow title="Sola" />
      <CmsRow title="Con stato" end="Nuovo" />
    </CmsList>,
  )
  const [bare, closed] = screen.getAllByRole('listitem')

  // Astryx draws a slot for any element it is given, even one with nothing in.
  expect(bare?.querySelector('.astryx-hstack, .astryx-stack')).toBeNull()
  expect(closed?.textContent).toContain('Nuovo')
})

test('a row says what is wrong with it under its description', () => {
  render(
    <CmsList>
      <CmsRow title="/vecchio" description="→ /nuovo" error="Non va." />
    </CmsList>,
  )

  const item = screen.getByRole('listitem')
  expect(item.textContent).toContain('→ /nuovo')
  expect(item.textContent).toContain('Non va.')
})
