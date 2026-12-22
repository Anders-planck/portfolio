// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { LayerStack } from './layer-stack'

afterEach(cleanup)

const ITEMS = [
  { key: 'app', number: '01', title: 'App', colorClasses: '' },
  { key: 'api', number: '02', title: 'API', colorClasses: '' },
]

test('a still stack stands apart, each layer numbered and named', () => {
  render(
    <LayerStack
      layers={{ items: ITEMS, activeIndex: undefined, onPoint: vi.fn() }}
    />,
  )

  const [first, second] = screen.getAllByTestId('block-layer')
  expect(first?.textContent).toBe('01App')
  // Placed by classes, so the server's page already shows them apart.
  expect(first?.classList).toContain('layer-still-full')
  expect(first?.classList).toContain('layer-index-0')
  expect(second?.classList).toContain('layer-index-1')
  expect(first?.parentElement?.classList).toContain('layer-count-2')
})

test('the compact stack shows the numbers alone', () => {
  render(
    <LayerStack
      isCompact
      layers={{ items: ITEMS, activeIndex: undefined, onPoint: vi.fn() }}
    />,
  )

  const [first] = screen.getAllByTestId('block-layer')
  expect(first?.textContent).toBe('01')
  expect(first?.classList).toContain('layer-still-compact')
})

test('pointing at a layer says which, and leaving says none', () => {
  const onPoint = vi.fn()
  render(
    <LayerStack layers={{ items: ITEMS, activeIndex: undefined, onPoint }} />,
  )

  fireEvent.mouseEnter(screen.getByText('API'))
  fireEvent.mouseLeave(screen.getByText('API'))

  expect(onPoint.mock.calls).toEqual([[1], [undefined]])
})
