// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { CmsSplit } from './cms-split'

afterEach(cleanup)

function renderSplit() {
  render(
    <CmsSplit wide={<p>colonna larga</p>} narrow={<p>colonna stretta</p>} />,
  )
}

test('the split shows both its columns', () => {
  renderSplit()

  expect(screen.getByText('colonna larga')).toBeDefined()
  expect(screen.getByText('colonna stretta')).toBeDefined()
})

test('the wide column comes before the narrow one', () => {
  renderSplit()

  const wide = screen.getByText('colonna larga')
  const narrow = screen.getByText('colonna stretta')
  expect(
    wide.compareDocumentPosition(narrow) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy()
})
