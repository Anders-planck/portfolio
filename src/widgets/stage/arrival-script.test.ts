import { runInNewContext } from 'node:vm'

import { describe, expect, it } from 'vitest'

import {
  toCounterText,
  toStagePercent,
} from '../../shared/stage-progress/stage-counter'
import { LAND } from './arrival-script'
import { toStageProgress } from './to-stage-progress'

const VIEWPORT_HEIGHT_PX = 900
const STAGE = { top: -1234, height: 5000 }
/** An id a CSS selector would break on unescaped. */
const CHAPTER_ID = 'a"b\\c'

function land() {
  const marked: string[] = []
  const selectors: string[] = []
  const written = { progress: '', counter: '' }
  const section = {
    id: CHAPTER_ID,
    getBoundingClientRect: () => ({ top: 0 }),
    setAttribute: () => marked.push('section'),
  }
  const stage = {
    getBoundingClientRect: () => STAGE,
    style: {
      setProperty: (_name: string, value: string) => {
        written.progress = value
      },
    },
  }
  const counter = {
    set textContent(text: string) {
      written.counter = text
    },
  }
  const document = {
    querySelectorAll: () => [section],
    querySelector: (selector: string) => {
      selectors.push(selector)
      if (selector === '[data-stage]') return stage
      if (selector === '[data-stage-counter]') return counter
      return { setAttribute: () => marked.push(selector) }
    },
  }
  runInNewContext(LAND, {
    document,
    performance: { getEntriesByType: () => [{ type: 'navigate' }] },
    location: { hash: '' },
    innerHeight: VIEWPORT_HEIGHT_PX,
    CSS: { escape: (id: string) => id.replace(/["\\]/g, '\\$&') },
  })
  return { marked, selectors, written }
}

describe('the arrival script', () => {
  it('writes the progress and the counter as the drive and the header do', () => {
    const progress = toStageProgress({
      stageTopPx: STAGE.top,
      stageHeightPx: STAGE.height,
      viewportHeightPx: VIEWPORT_HEIGHT_PX,
    })

    const { written } = land()

    expect(written.progress).toBe(String(progress))
    expect(written.counter).toBe(toCounterText(toStagePercent(progress)))
    expect(written.counter).toBe('030 / 100')
  })

  it('escapes the chapter id it looks the index entry up by', () => {
    const { selectors, marked } = land()

    expect(selectors).toContain('[data-index-chapter="a\\"b\\\\c"]')
    expect(marked).toHaveLength(2)
  })
})
