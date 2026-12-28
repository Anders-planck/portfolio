// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import type { Id } from '../../../convex/_generated/dataModel'
import {
  type ReleaseEntry,
  ReleaseList,
  toReleaseSummary,
} from './release-list'

afterEach(cleanup)

const AT = Date.UTC(2026, 11, 2, 9, 0)

/** A status with the failure it goes with. */
type Outcome =
  | { status?: 'scheduled' | 'published'; failure?: null }
  | { status: 'failed'; failure: NonNullable<ReleaseEntry['failure']> }

function release(
  overrides: Partial<Omit<ReleaseEntry, 'status' | 'failure'>> & Outcome,
): ReleaseEntry {
  return {
    releaseId: 'r1' as Id<'releases'>,
    kind: 'publish',
    status: 'published',
    note: '',
    at: AT,
    failure: null,
    restoredReleaseId: null,
    documents: [{ collection: 'note', key: 'uno', title: 'Una nota' }],
    warningCount: 0,
    isCurrent: false,
    ...overrides,
  }
}

test('without releases the list says nothing was published', () => {
  render(<ReleaseList releases={[]} onRollback={vi.fn()} />)

  expect(screen.getByText('Non hai ancora pubblicato niente.')).toBeDefined()
})

test('a release shows what it carried, its note and that it is live', () => {
  render(
    <ReleaseList
      releases={[release({ note: 'Prima volta', isCurrent: true })]}
      onRollback={vi.fn()}
    />,
  )

  expect(screen.getByText(/· Nota · Una nota$/)).toBeDefined()
  expect(screen.getByText('Prima volta')).toBeDefined()
  expect(screen.getAllByText('Online ora').length).toBeGreaterThan(0)
})

test('only an older published release can be gone back to', () => {
  const onRollback = vi.fn()
  const older = release({ releaseId: 'r1' as Id<'releases'> })
  render(
    <ReleaseList
      releases={[
        release({ releaseId: 'r2' as Id<'releases'>, isCurrent: true }),
        older,
        release({ releaseId: 'r3' as Id<'releases'>, status: 'scheduled' }),
      ]}
      onRollback={onRollback}
    />,
  )

  expect(screen.getAllByRole('button')).toHaveLength(1)
  fireEvent.click(screen.getByRole('button', { name: /^Torna qui/ }))
  expect(onRollback).toHaveBeenCalledWith(older)
})

test('a failed release says why and a rollback says what it restored', () => {
  render(
    <ReleaseList
      releases={[
        release({
          releaseId: 'r4' as Id<'releases'>,
          kind: 'rollback',
          restoredReleaseId: 'r1' as Id<'releases'>,
          documents: [],
        }),
        release({ failure: 'rules', status: 'failed' }),
      ]}
      onRollback={vi.fn()}
    />,
  )

  expect(screen.getByText('Non riuscita: bloccata dai controlli')).toBeDefined()
  expect(screen.getByText(/Il sito com’era dopo il/)).toBeDefined()
})

test('one warning is said in the singular', () => {
  render(
    <ReleaseList
      releases={[release({ warningCount: 1 })]}
      onRollback={vi.fn()}
    />,
  )

  expect(screen.getByText(/· 1 avviso$/)).toBeDefined()
})

test.each([
  [2, 'Nota · N1, Nota · N2'],
  [3, 'Nota · N1, Nota · N2 e un altro'],
  [9, 'Nota · N1, Nota · N2 e altri 7'],
])('a release of %i documents names two at most', (count, summary) => {
  const documents = Array.from({ length: count }, (_, index) => ({
    collection: 'note' as const,
    key: `n${String(index + 1)}`,
    title: `N${String(index + 1)}`,
  }))

  expect(toReleaseSummary(release({ documents }), [])).toBe(summary)
})

test('a failed release says when it was due and opens what failed it', () => {
  render(
    <ReleaseList
      releases={[
        release({ failure: 'rules', status: 'failed', note: 'Review agenti' }),
        release({
          releaseId: 'r5' as Id<'releases'>,
          failure: 'file',
          status: 'failed',
          note: 'Copertina nuova',
        }),
      ]}
      onRollback={vi.fn()}
    />,
  )

  expect(
    screen.getAllByText(/^Programmata per .+ · Nota · Una nota$/),
  ).toHaveLength(2)
  expect(
    screen
      .getByRole('link', { name: 'Apri: Review agenti' })
      .getAttribute('href'),
  ).toBe('/cms/note/uno')
  // A stale file failed it, even beside a document: the file waits in Media.
  expect(
    screen
      .getByRole('link', { name: 'Apri: Copertina nuova' })
      .getAttribute('href'),
  ).toBe('/cms/media')
  // A file is newer content too, said as a document's conflict.
  expect(
    screen.getByText('Non riuscita: contenuti più recenti già pubblicati'),
  ).toBeDefined()
  expect(screen.queryByRole('button', { name: /^Torna qui/ })).toBeNull()
})

test('a media in the Cestino failed it: it says so and opens the Cestino', () => {
  render(
    <ReleaseList
      releases={[
        release({
          failure: 'trash',
          status: 'failed',
          note: 'Schermata nuova',
          documents: [],
        }),
      ]}
      onRollback={vi.fn()}
    />,
  )

  expect(screen.getByText('Non riuscita: un file è nel Cestino')).toBeDefined()
  expect(
    screen
      .getByRole('link', { name: 'Apri: Schermata nuova' })
      .getAttribute('href'),
  ).toBe('/cms/cestino')
  // A release of files only names no kind after its date.
  expect(screen.getByText(/^Programmata per [^·]+$/)).toBeDefined()
})

test('a failed release always carries what failed it', () => {
  // @ts-expect-error a failed release without a cause is no entry
  const entry: ReleaseEntry = {
    ...release({}),
    status: 'failed',
    failure: null,
  }

  expect(entry.status).toBe('failed')
})

test('the release Panoramica links to comes into view', () => {
  const scrolled: string[] = []
  vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(function (
    this: Element,
  ) {
    scrolled.push(this.textContent)
  })
  window.location.hash = '#release-r2'

  render(
    <ReleaseList
      releases={[
        release({ note: 'Prima' }),
        release({
          releaseId: 'r2' as Id<'releases'>,
          note: 'Programmata',
          status: 'failed',
          failure: 'rules',
        }),
      ]}
      onRollback={vi.fn()}
    />,
  )

  expect(scrolled).toHaveLength(1)
  expect(scrolled[0]).toContain('Programmata')
  window.location.hash = ''
  vi.restoreAllMocks()
})
