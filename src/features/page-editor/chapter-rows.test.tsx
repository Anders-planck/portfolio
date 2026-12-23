// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { ChapterRows } from './chapter-rows'
import { PAGE_CONTENT, PAGE_FIELDS } from './page-editor.fixture'

afterEach(cleanup)

test('a row shows its number, name and title, says it is hidden and opens its chapter', () => {
  const onOpen = vi.fn()
  const [, fields] = PAGE_FIELDS.chapters
  const [, copy] = PAGE_CONTENT.chapters
  if (fields === undefined || copy === undefined) {
    throw new Error('The fixture has a second chapter')
  }
  const chapter = { ...fields, isVisible: false }
  render(
    <ChapterRows
      rows={[
        {
          chapter,
          copy,
          name: 'AI',
          number: '01',
        },
      ]}
      openKey={null}
      heroTitle="Software Engineer."
      slabCount={5}
      onOpen={onOpen}
    />,
  )

  const row = screen.getByRole('listitem')
  expect(row.textContent).toContain('01')
  expect(row.textContent).toContain(copy.title)
  expect(row.textContent).toContain('Nascosto')
  fireEvent.click(screen.getByRole('button', { name: /AI/ }))
  expect(onOpen).toHaveBeenCalledWith(chapter.key)
})
