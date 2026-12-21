// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { HOME_EDITOR_LIMITS } from '../../entities/home/home.fixture'
import type { ChapterFields } from '../../entities/page/page-draft'
import { ChapterEditor } from './chapter-editor'
import { PAGE_CONTENT } from './page-editor.fixture'

afterEach(cleanup)

const AI_CHAPTER: ChapterFields = {
  key: 'ai',
  scrollShare: 16,
  isVisible: true,
  source: 'page',
}

function renderChapter(
  chapter: ChapterFields = AI_CHAPTER,
  edited: { indexLabel?: string } = {},
) {
  const onChapterChange = vi.fn()
  const onCopyChange = vi.fn()
  const onMove = vi.fn()
  const copy = PAGE_CONTENT.chapters[1]
  if (copy === undefined) {
    throw new Error('Expected the AI chapter copy')
  }
  render(
    <ChapterEditor
      chapterNumber="03"
      chapter={chapter}
      copy={{ ...copy, ...edited }}
      scrollRange={{ scrollRangeStartPercent: 53, scrollRangeEndPercent: 69 }}
      limits={HOME_EDITOR_LIMITS}
      canMoveUp
      canMoveDown
      onChapterChange={onChapterChange}
      onCopyChange={onCopyChange}
      onMove={onMove}
    />,
  )
  return { onChapterChange, onCopyChange, onMove }
}

test('the chapter is a region named by its number and eyebrow, with its scroll range', () => {
  renderChapter()

  expect(
    screen.getByRole('region', { name: '03 · Come uso l’AI' }),
  ).toBeDefined()
  expect(screen.getByText(/Scroll 53–69%/)).toBeDefined()
})

test('points are typed one per line; empty lines are no point', () => {
  const { onCopyChange } = renderChapter()

  fireEvent.change(screen.getByLabelText('Punti, uno per riga'), {
    target: { value: 'Errori\n\nCodice morto' },
  })

  expect(onCopyChange).toHaveBeenLastCalledWith({
    points: ['Errori', 'Codice morto'],
  })
})

test('visibility and source are shared settings of the chapter', () => {
  const { onChapterChange } = renderChapter()

  fireEvent.click(screen.getByLabelText('Visibile'))

  expect(onChapterChange).toHaveBeenCalledWith({ isVisible: false })
})

test('the move buttons step the chapter up and down', () => {
  const { onMove } = renderChapter()

  fireEvent.click(
    screen.getByRole('button', { name: 'Sposta su 03 · Come uso l’AI' }),
  )
  fireEvent.click(
    screen.getByRole('button', { name: 'Sposta giù 03 · Come uso l’AI' }),
  )

  expect(onMove.mock.calls).toEqual([[-1], [1]])
})

test('the projects source names how many slabs the gallery shows', () => {
  renderChapter({ ...AI_CHAPTER, source: 'projects' })

  expect(screen.getAllByText('Progetti · primi 5').length).toBeGreaterThan(0)
})

test('only a chapter with its own copy has the points', () => {
  renderChapter({ ...AI_CHAPTER, source: 'milestones' })

  expect(screen.queryByLabelText('Punti, uno per riga')).toBeNull()
})

test('the short name in the chapter index is edited on its own', () => {
  const { onCopyChange } = renderChapter()

  fireEvent.change(
    screen.getByLabelText('Nome nell’indice (vuoto: l’occhiello)'),
    { target: { value: 'IA' } },
  )

  expect(onCopyChange).toHaveBeenLastCalledWith({ indexLabel: 'IA' })
})

test('a chapter with a short name is headed by it', () => {
  renderChapter(AI_CHAPTER, { indexLabel: 'AI' })

  expect(screen.getByRole('region', { name: '03 · AI' })).toBeDefined()
})
