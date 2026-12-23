// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { HOME_EDITOR_LIMITS } from '../../entities/home/home.fixture'
import { OpenChapterPanel } from './open-chapter-panel'
import { PAGE_CONTENT, PAGE_FIELDS } from './page-editor.fixture'

afterEach(cleanup)

const ROWS = PAGE_CONTENT.chapters.flatMap((copy, index) => {
  const chapter = PAGE_FIELDS.chapters[index]
  return chapter === undefined
    ? []
    : [{ chapter, copy, name: copy.eyebrow, number: `0${String(index)}` }]
})

test('the neighbours of the last chapter go round to the first', () => {
  const onOpen = vi.fn()
  render(
    <OpenChapterPanel
      rows={ROWS}
      openKey="ai"
      scrollRanges={[]}
      limits={HOME_EDITOR_LIMITS}
      onOpen={onOpen}
      onChapterChange={vi.fn()}
      onCopyChange={vi.fn()}
      onMove={vi.fn()}
    />,
  )

  const [, next] = screen.getAllByRole('button', { name: 'Hero' })
  fireEvent.click(next ?? document.body)
  expect(onOpen).toHaveBeenCalledWith('hero')
})
