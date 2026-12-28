// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { PublishBlockedNotice } from './publish-blocked-notice'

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

test('a blocked publish counts its blocks and says each, warnings left out', () => {
  render(
    <PublishBlockedNotice
      publishState={{
        kind: 'answered',
        outcome: {
          status: 'blocked',
          findings: [
            block('project-problem-title', 'problemTitle'),
            { ...block('translation-coverage', 'title'), severity: 'warn' },
            block('project-title', 'title'),
          ],
        },
      }}
    />,
  )

  expect(screen.getByRole('alert').textContent).toBe(
    'Pubblicazione bloccata dai controlli. 2 blocchi: manca il titolo del problema · italiano. Manca il titolo · italiano.',
  )
})

test('any other outcome says nothing beside the button', () => {
  render(<PublishBlockedNotice publishState={{ kind: 'unconfirmed' }} />)

  expect(screen.queryByRole('alert')).toBeNull()
})
