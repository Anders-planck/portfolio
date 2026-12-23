// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { MilestoneDraft } from './milestone-draft'

vi.mock('convex/react', () => ({ useMutation: () => vi.fn() }))
afterEach(cleanup)

const PROPS = {
  milestoneKey: 'madisoft',
  locale: 'it',
  limits: {
    year: { min: 1990, max: 2099 },
    bullets: 6,
    tags: 8,
    noteLength: 200,
    itemLength: 160,
    maxMilestones: 10,
    maxStats: 6,
  },
  report: {
    onSaveState: () => undefined,
    retryRef: { current: () => undefined },
  },
  onTitleChange: () => undefined,
  keptTexts: new Map(),
  onSaveLost: () => undefined,
} as const

test('a draft on the way says so', () => {
  render(
    <MilestoneDraft {...PROPS} draft={{ data: undefined, isError: false }} />,
  )

  expect(screen.getByText('Caricamento del CMS…')).toBeDefined()
})

test('a draft that cannot be read says so', () => {
  render(
    <MilestoneDraft {...PROPS} draft={{ data: undefined, isError: true }} />,
  )

  expect(screen.getByRole('alert')).toBeDefined()
})
