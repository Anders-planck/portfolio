// @vitest-environment happy-dom
import { cleanup, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { READY_HOME } from '../../entities/home/home.fixture'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { HomeChapterPreface } from './home-chapter-preface'

afterEach(cleanup)

const sectionOf = (key: string) => {
  const chapter = READY_HOME.chapters.find((entry) => entry.key === key)
  if (chapter === undefined) {
    throw new Error(`No chapter ${key} in the fixture`)
  }
  return chapter.section
}

test('the opening shows its status, with a dot while available', async () => {
  renderAtPath(<HomeChapterPreface section={sectionOf('hero')} />, '/')

  expect(await screen.findByText('Software Engineer · Ferrara')).toBeDefined()
  expect(screen.getByRole('img', { name: 'Disponibile' })).toBeDefined()
})

test('a chapter without a status has nothing above its heading', () => {
  const { container } = renderAtPath(
    <HomeChapterPreface section={sectionOf('discipline')} />,
    '/',
  )

  expect(container.textContent).toBe('')
})
