// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { ChapterStrip } from './chapter-strip'

afterEach(cleanup)

test('each visible chapter has a block that says its share and opens it', () => {
  const onOpen = vi.fn()
  render(
    <ChapterStrip
      chapters={[
        {
          key: 'hero',
          name: 'Hero',
          range: { scrollRangeStartPercent: 0, scrollRangeEndPercent: 40 },
        },
        { key: 'hidden', name: 'Nascosto', range: null },
      ]}
      onOpen={onOpen}
    />,
  )

  const [block, ...others] = screen.getAllByRole('button')
  expect(others).toHaveLength(0)
  expect(block?.textContent).toContain('40%')
  fireEvent.click(screen.getByRole('button'))
  expect(onOpen).toHaveBeenCalledWith('hero')
})
