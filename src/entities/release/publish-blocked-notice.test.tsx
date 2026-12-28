// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { PublishBlockedNotice, toBlocksBeside } from './publish-blocked-notice'
import type { PublishState } from './publish-outcome-banner'

afterEach(cleanup)

const block = (rule: string, field: string) => ({
  rule,
  severity: 'block' as const,
  collection: 'project' as const,
  key: 'expo',
  field,
  locale: 'it' as const,
  message: '',
})

const BLOCKED: PublishState = {
  kind: 'answered',
  outcome: { status: 'blocked', findings: [] },
}

test('a blocked publish counts its blocks and says each, warnings left out', () => {
  const findings = [
    block('project-problem-title', 'problemTitle'),
    { ...block('translation-coverage', 'title'), severity: 'warn' as const },
    block('project-title', 'title'),
  ]
  render(<PublishBlockedNotice blocks={toBlocksBeside(BLOCKED, findings)} />)

  expect(screen.getByRole('alert').textContent).toBe(
    'Pubblicazione bloccata dai controlli. 2 blocchi: manca il titolo del problema · italiano. Manca il titolo · italiano.',
  )
})

test('the blocks beside the button are the ones still there, none for any other outcome', () => {
  const title = block('project-title', 'title')

  expect(toBlocksBeside(BLOCKED, [])).toEqual([])
  expect(toBlocksBeside(BLOCKED, [title])).toEqual([title])
  expect(toBlocksBeside({ kind: 'unconfirmed' }, [title])).toEqual([])
})

test('no blocks say nothing beside the button', () => {
  render(<PublishBlockedNotice blocks={[]} />)

  expect(screen.queryByRole('alert')).toBeNull()
})

test('a step without its role or short name says which', () => {
  const missing = (field: string) => ({
    ...block('milestone-name', field),
    collection: 'milestone' as const,
  })
  render(
    <PublishBlockedNotice blocks={[missing('title'), missing('faceLabel')]} />,
  )

  expect(screen.getByRole('alert').textContent).toBe(
    'Pubblicazione bloccata dai controlli. 2 blocchi: manca il ruolo · italiano. Manca il nome breve · italiano.',
  )
})
