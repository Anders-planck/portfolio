// @vitest-environment happy-dom
import { act, cleanup, render, screen } from '@testing-library/react'
import { useRef } from 'react'
import { afterEach, expect, test } from 'vitest'

import {
  reportStageProgress,
  useIsStageMoving,
  useOnStageProgress,
} from './stage-progress-store'

afterEach(() => {
  cleanup()
  reportStageProgress(undefined)
})

let renderCount = 0

function Reader() {
  renderCount += 1
  const isMoving = useIsStageMoving()
  const outputRef = useRef<HTMLOutputElement>(null)
  useOnStageProgress((next) => {
    if (outputRef.current !== null) {
      outputRef.current.textContent = String(next)
    }
  })
  return <output ref={outputRef}>{isMoving ? 'moving' : 'none'}</output>
}

test('a reader shows no progress until a Stage reports one', () => {
  render(<Reader />)
  expect(screen.getByRole('status').textContent).toBe('none')
})

test('readers hear a Stage start and stop, and write each percent themselves', () => {
  render(<Reader />)
  act(() => {
    reportStageProgress(42)
  })
  expect(screen.getByRole('status').textContent).toBe('42')
  act(() => {
    reportStageProgress(undefined)
  })
  expect(screen.getByRole('status').textContent).toBe('none')
})

test('a new percent renders nothing', () => {
  render(<Reader />)
  act(() => {
    reportStageProgress(1)
  })
  const rendersBefore = renderCount
  act(() => {
    reportStageProgress(2)
    reportStageProgress(3)
  })
  expect(renderCount).toBe(rendersBefore)
})
