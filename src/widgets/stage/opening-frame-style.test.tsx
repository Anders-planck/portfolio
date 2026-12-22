// @vitest-environment happy-dom
import { cleanup, render } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { toHeldBlockPose } from '../../features/block/block-pose'
import { DEFAULT_BLOCK_SETTINGS } from '../../features/block/block-settings'
import { IMMERSIVE_MEDIA_QUERY } from './immersive-media-query'
import { OpeningFrameStyle } from './opening-frame-style'

afterEach(cleanup)

function readCss() {
  const { container } = render(
    <OpeningFrameStyle
      sceneId="scene"
      settings={DEFAULT_BLOCK_SETTINGS}
      chapters={[
        {
          id: 'first',
          scrollRangeStart: 0,
          scrollRangeEnd: 0.5,
          blockPose: toHeldBlockPose({ yawDeg: 0, scale: 1 }),
        },
        {
          id: 'second',
          scrollRangeStart: 0.5,
          scrollRangeEnd: 1,
          blockPose: {
            ...toHeldBlockPose({ yawDeg: 90, scale: 0.5 }),
            stageOffset: { xRem: 22, yRem: 2.5 },
          },
        },
      ]}
    />,
  )
  return container.querySelector('style')?.textContent ?? ''
}

test('places the stage and the Block for the opening, in the immersive layout only', () => {
  const css = readCss()
  expect(css.startsWith(`@media ${IMMERSIVE_MEDIA_QUERY}{`)).toBe(true)
  expect(css).toContain(
    '[data-scene="scene"]{transform:translate(16rem, 0rem)}',
  )
  expect(css).toContain(
    '[data-scene="scene"] [data-block]{transform:rotateX(-14deg) rotateY(20deg) scale(1)}',
  )
})

test('places them for the chapter the page lands on', () => {
  const css = readCss()
  expect(css).toContain(
    'body:is(:has([id="second"][data-here]),:not(:has([data-here])):has([id="second"]:target)) [data-scene="scene"]{transform:translate(22rem, 2.5rem)}',
  )
  expect(css).toContain(
    'body:is(:has([id="second"][data-here]),:not(:has([data-here])):has([id="second"]:target)) [data-scene="scene"] [data-block]{transform:rotateX(-14deg) rotateY(110deg) scale(0.5)}',
  )
})

test('nothing eases before the drive has placed the Block', () => {
  expect(readCss()).toContain(
    '[data-scene="scene"]:not(:has([data-driven])),[data-scene="scene"] [data-block]:not([data-driven]){transition:none}',
  )
})
