// @vitest-environment happy-dom
import { act, cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { Stage } from './stage'
import {
  ANIMATED_FINE_POINTER,
  renderForReader,
  stubScreenWidth,
  TEST_CHAPTERS,
  TEST_FACES,
} from './stage.fixture'

const scrollIntoView =
  vi.fn<(options?: ScrollIntoViewOptions | boolean) => void>()

beforeEach(() => {
  scrollIntoView.mockClear()
  Element.prototype.scrollIntoView = scrollIntoView
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

function renderStage() {
  return renderForReader(
    <Stage chapters={TEST_CHAPTERS} faces={TEST_FACES} />,
    ANIMATED_FINE_POINTER,
  )
}

test('every chapter is a section with its anchor and heading, in order', async () => {
  stubScreenWidth({ isWide: false })
  const { container } = renderStage()
  expect(
    await screen.findByRole('heading', {
      level: 1,
      name: 'Titolo di apertura',
    }),
  ).toBeDefined()
  expect(
    Array.from(container.querySelectorAll('section')).map(
      (section) => section.id,
    ),
  ).toEqual(['inizio', 'mezzo', 'fine'])
})

test('outside the immersive layout the Block is a still picture', async () => {
  stubScreenWidth({ isWide: false })
  renderStage()
  await screen.findAllByRole('heading')
  expect(screen.queryByRole('group', { name: 'Blocco' })).toBeNull()
})

test('in the immersive layout the Block is driven', async () => {
  stubScreenWidth({ isWide: true })
  renderStage()
  expect(await screen.findByRole('group', { name: 'Blocco' })).toBeDefined()
})

test('the chapter the scroll is in is the active one', async () => {
  stubScreenWidth({ isWide: true })
  let scrolledPx = 0
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
    () => new DOMRect(0, -scrolledPx, 1000, 2000),
  )
  renderStage()
  const opening = await screen.findByRole('group', { name: 'Capitolo' })
  expect(opening.textContent).toContain('00 / 02 · Inizio')

  scrolledPx = 1200
  act(() => {
    window.dispatchEvent(new Event('scroll'))
  })
  await vi.waitFor(() => {
    expect(
      screen.getByRole('group', { name: 'Capitolo' }).textContent,
    ).toContain('02 / 02 · Fine')
  })
  expect(document.getElementById('fine')?.getAttribute('data-active')).toBe(
    'true',
  )
})

test('next scrolls to the following chapter and puts it in the address', async () => {
  stubScreenWidth({ isWide: true })
  const scrollTo = vi
    .spyOn(window, 'scrollTo')
    .mockImplementation(() => undefined)
  const { router } = renderStage()
  fireEvent.click(
    await screen.findByRole('button', { name: 'Capitolo successivo' }),
  )
  expect(scrollTo).toHaveBeenLastCalledWith({
    top: expect.any(Number),
    behavior: expect.any(String),
  })
  scrollTo.mockRestore()
  await vi.waitFor(() => {
    expect(router.state.location.hash).toBe('mezzo')
  })
})

test('a second next while the first is on its way goes one chapter further', async () => {
  stubScreenWidth({ isWide: true })
  const { router } = renderStage()
  const next = await screen.findByRole('button', {
    name: 'Capitolo successivo',
  })
  fireEvent.click(next)
  fireEvent.click(next)
  await vi.waitFor(() => {
    expect(router.state.location.hash).toBe('fine')
  })
})
