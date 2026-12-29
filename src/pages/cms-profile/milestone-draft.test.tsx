// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { readFieldInError } from '../../entities/draft/entry-errors'
import { HeldTexts } from '../../entities/draft/held-texts'
import type { EditableMilestoneDraft } from '../../entities/milestone/milestone-draft'
import type { Locale } from '../../shared/i18n/locale'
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

const DRAFT: EditableMilestoneDraft = {
  collection: 'milestone',
  revision: 3,
  savedAt: 1,
  fields: {
    startedOn: { year: 2023, month: 3 },
    endedOn: { year: 2024, month: 12 },
    faceNumber: 1,
  },
  content: {
    title: 'Software Engineer · Madisoft',
    faceLabel: '',
    indexLabel: '',
    percorsoTitle: '',
    note: '',
    bullets: [],
    tags: [],
  },
}

/** A step's draft as the Profile holds it, under the page's held texts. */
function toPage(milestoneKey: string, locale: Locale) {
  return (
    <HeldTexts scope="shared">
      <MilestoneDraft
        {...PROPS}
        milestoneKey={milestoneKey}
        locale={locale}
        draft={{ data: DRAFT, isError: false }}
      />
    </HeldTexts>
  )
}

test.each([
  {
    label: 'Anno di inizio',
    typed: '1800',
    saved: '2023',
    message: 'Scrivi un anno da 1990 a 2099.',
  },
  {
    label: 'Anno di fine',
    typed: '2019',
    saved: '2024',
    message: 'È prima dell’inizio, marzo 2023.',
  },
])(
  'a refused $label outlives the locale switch, and stays with its step',
  ({ label, typed, saved, message }) => {
    const { rerender } = render(toPage('madisoft', 'it'))
    const year = screen.getByLabelText(label)
    fireEvent.change(year, { target: { value: typed } })
    fireEvent.blur(year)

    rerender(toPage('madisoft', 'en'))
    rerender(toPage('madisoft', 'it'))

    expect(screen.getByLabelText<HTMLInputElement>(label).value).toBe(typed)
    expect(screen.getAllByText(message)).not.toEqual([])

    rerender(toPage('acube', 'it'))

    expect(screen.getByLabelText<HTMLInputElement>(label).value).toBe(saved)
    expect(screen.queryByText(message)).toBeNull()
  },
)

test('a step set going on lets its refused end year go with the field', () => {
  render(toPage('madisoft', 'it'))
  const endYear = screen.getByLabelText('Anno di fine')
  fireEvent.change(endYear, { target: { value: '1800' } })
  fireEvent.blur(endYear)
  expect(readFieldInError()).toBe('Anno di fine')

  fireEvent.click(screen.getByRole('switch', { name: 'In corso' }))

  expect(screen.queryByLabelText('Anno di fine')).toBeNull()
  expect(readFieldInError()).toBeNull()
})
