// @vitest-environment happy-dom
import { cleanup, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { DEFAULT_MOTION_KNOBS } from '../../features/motion/motion-knobs'
import { MotionSettingsContext } from '../../features/motion/motion-provider'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { NoteRow } from './note-row'

afterEach(cleanup)

test('a row links the note by its title and shows date, state and topic', async () => {
  renderAtPath(
    <NoteRow
      entry={{
        slug: 'review',
        title: [{ kind: 'text', text: 'Rivedere il codice', marks: [] }],
        summary: [{ kind: 'text', text: 'Cinque errori.', marks: [] }],
        publishedAt: 0,
        topic: 'ai',
        readingMinutes: 7,
      }}
      href="/note/review"
      date="24 nov 2026"
      meta="AI · 7 min"
      status="Pubblicata"
      cursorLabel="Leggi"
      entranceIndex={0}
    />,
    '/note',
  )

  const link = await screen.findByRole('link', { name: /Rivedere il codice/ })
  expect(link.getAttribute('href')).toBe('/note/review')
  for (const text of ['24 nov 2026', 'AI · 7 min', 'Pubblicata']) {
    expect(screen.getByText(text)).toBeDefined()
  }
})

test('with the cascade off in the CMS a row does not wait to come in', async () => {
  renderAtPath(
    <MotionSettingsContext
      value={{
        mode: 'animated',
        pointer: 'fine',
        knobs: { ...DEFAULT_MOTION_KNOBS, isStaggerOn: false },
      }}
    >
      <NoteRow
        entry={{
          slug: 'review',
          title: [{ kind: 'text', text: 'Rivedere il codice', marks: [] }],
          summary: [],
          publishedAt: 0,
          topic: 'ai',
          readingMinutes: 7,
        }}
        href="/note/review"
        date="24 nov 2026"
        meta="AI · 7 min"
        status="Pubblicata"
        cursorLabel="Leggi"
        entranceIndex={1}
      />
    </MotionSettingsContext>,
    '/note',
  )

  const row = await screen.findByRole('listitem')
  expect(row.className).not.toContain('animate-stagger')
  expect(row.className).not.toContain('entrance-step')
})
