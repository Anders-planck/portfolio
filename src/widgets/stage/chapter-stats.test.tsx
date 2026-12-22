// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { ChapterStats } from './chapter-stats'

afterEach(cleanup)

test('the figures are a named list of labels and values', () => {
  render(
    <ChapterStats label="In breve" stats={[{ label: 'Lingue', value: '3' }]} />,
  )

  const list = screen.getByLabelText('In breve')
  expect(list.tagName).toBe('DL')
  expect(list.querySelector('dt')?.textContent).toBe('Lingue')
  expect(list.querySelector('dd')?.textContent).toBe('3')
})
