// @vitest-environment happy-dom
import { act } from '@testing-library/react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { expect, test, vi } from 'vitest'

import { ChapterSection } from './chapter-section'
import { TEST_CHAPTERS } from './stage.fixture'

vi.mock('../../shared/i18n/use-locale', () => ({ useLocale: () => 'it' }))

// `arrival-script.tsx` marks the section the page lands on before React does.
test('a section marked before React hydrates it raises no mismatch', async () => {
  const [chapter] = TEST_CHAPTERS
  if (chapter === undefined) {
    throw new Error('the fixture has an opening chapter')
  }
  const element = (
    <ChapterSection
      chapter={chapter}
      chapterIndex={0}
      lengthInViewports={1}
      isActive
    />
  )
  const container = document.createElement('div')
  container.innerHTML = renderToString(element)
  container.querySelector('section')?.setAttribute('data-here', '')
  const reported = vi.spyOn(console, 'error')
  await act(() => {
    hydrateRoot(container, element)
    return Promise.resolve()
  })
  expect(reported).not.toHaveBeenCalled()
})
