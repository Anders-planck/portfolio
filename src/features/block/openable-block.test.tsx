// @vitest-environment happy-dom
import { Stack } from '@astryxdesign/core/Stack'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import type { BlockLayers } from './layer-stack'
import { OpenableBlock } from './openable-block'

afterEach(cleanup)

const LAYERS: BlockLayers = {
  items: [{ key: 'app', number: '01', title: 'App', colorClasses: '' }],
  activeIndex: undefined,
  onPoint: () => undefined,
}
const DRIVEN = { stackRef: null, setLayerElement: () => null }

function block(isOpen: boolean, isDriven = true) {
  return (
    <Stack role="group" tabIndex={-1} aria-label="Blocco">
      <OpenableBlock
        layers={LAYERS}
        isOpen={isOpen}
        driven={isDriven ? DRIVEN : undefined}
      >
        <button type="button">Faccia</button>
      </OpenableBlock>
    </Stack>
  )
}

const isInert = () => screen.getByText('Faccia').closest('[inert]') !== null
const isLayerShown = () =>
  screen.getByText('App').closest('.opacity-0') === null

test('open, the faces are inert and the layers show', () => {
  const view = render(block(false))
  expect(isInert()).toBe(false)
  expect(isLayerShown()).toBe(false)

  view.rerender(block(true))

  expect(isInert()).toBe(true)
  expect(isLayerShown()).toBe(true)
  expect(screen.getByText('App').closest('[aria-hidden="true"]')).not.toBeNull()
})

test('a still Block never opens: its layers wait hidden, out of assistive technology', () => {
  render(block(true, false))

  expect(isInert()).toBe(false)
  expect(isLayerShown()).toBe(false)
  expect(screen.getByText('App').closest('[aria-hidden="true"]')).not.toBeNull()
})

test('a focused face hands the focus to the Block before turning inert', () => {
  const view = render(block(false))
  screen.getByText('Faccia').focus()

  view.rerender(block(true))

  expect(document.activeElement).toBe(screen.getByRole('group'))
})
