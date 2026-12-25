// @vitest-environment happy-dom
import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { ManualCountPanel } from './manual-count-panel'
import { SourcePanel } from './source-panel'
import { SOURCES_OVERVIEW } from './sources.fixture'
import type { SourceRow } from './to-source-row-view'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

/** The CMS is a phone at and under 820px: every width query matches. */
function showAs(isPhone: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    media: query,
    matches: isPhone,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
}

function toUnread(key: string): SourceRow {
  const row = SOURCES_OVERVIEW.metrics.find((metric) => metric.key === key)
  if (row === undefined) {
    throw new Error(`the fixture has no ${key}`)
  }
  return { ...row, display: null, verifiedAt: null }
}

const PANELS = [
  {
    name: 'the source panel',
    show: () => (
      <SourcePanel row={toUnread('sdk-downloads')} onClose={vi.fn()} />
    ),
  },
  {
    name: 'the hand-count panel',
    show: () => (
      <ManualCountPanel
        row={toUnread('leco-test-files')}
        onClose={vi.fn()}
        onRecordManualCount={vi.fn()}
      />
    ),
  },
]

for (const { name, show } of PANELS) {
  for (const [shape, isPhone, role] of [
    ['desktop', false, 'complementary'],
    ['phone', true, 'dialog'],
  ] as const) {
    test(`with no value ${name} on ${shape} is titled «nessun valore», with no unit`, () => {
      showAs(isPhone)
      render(show())

      const panel = screen.getByRole(role, { name: 'nessun valore' })
      expect(within(panel).getByRole('heading', { level: 2 }).textContent).toBe(
        'nessun valore',
      )
    })
  }
}
