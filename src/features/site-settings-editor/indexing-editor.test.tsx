// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { IndexingEditor } from './indexing-editor'

afterEach(cleanup)

test.each([
  ['Sitemap automatica', { isSitemapEnabled: false }],
  ['Dati strutturati «Person» nella home', { isPersonDataEnabled: true }],
])('the switch %s writes its own setting', (label, edit) => {
  const onChange = vi.fn()
  render(
    <IndexingEditor
      fields={{ isSitemapEnabled: true, isPersonDataEnabled: false }}
      onChange={onChange}
    />,
  )

  fireEvent.click(screen.getByRole('switch', { name: label }))

  expect(onChange).toHaveBeenCalledWith(edit)
})

test('drafts are said to stay out of the search engines', () => {
  render(
    <IndexingEditor
      fields={{ isSitemapEnabled: true, isPersonDataEnabled: true }}
      onChange={vi.fn()}
    />,
  )

  expect(
    screen.getByText('Le bozze non vengono mai indicizzate.'),
  ).toBeDefined()
})
