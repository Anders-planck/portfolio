// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { CmsPageHeader } from './cms-page-header'

afterEach(cleanup)

test('the header names the screen with a level-1 heading and describes it', () => {
  render(<CmsPageHeader title="Tema e tipografia" description="Il tema." />)

  expect(
    screen.getByRole('heading', { level: 1, name: 'Tema e tipografia' }),
  ).toBeDefined()
  expect(screen.getByText('Il tema.')).toBeDefined()
})

test('the header shows the actions on its side', () => {
  render(
    <CmsPageHeader
      title="Animazioni"
      description="Le animazioni."
      actions={<button type="button">Pubblica</button>}
    />,
  )

  expect(screen.getByRole('button', { name: 'Pubblica' })).toBeDefined()
})

test('without actions the header has no buttons', () => {
  render(<CmsPageHeader title="Animazioni" description="Le animazioni." />)

  expect(screen.queryByRole('button')).toBeNull()
})

test('a description of elements is not forced into a paragraph', () => {
  const { container } = render(
    <CmsPageHeader
      title="Expo"
      description={
        <>
          <a href="/cms/progetti">Tutti i progetti</a>
          <div>Salvato</div>
        </>
      }
    />,
  )

  expect(container.querySelector('p div')).toBeNull()
  expect(screen.getByRole('link', { name: 'Tutti i progetti' })).toBeDefined()
})
