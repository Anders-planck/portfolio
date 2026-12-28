// @vitest-environment happy-dom
import { QueryClient } from '@tanstack/react-query'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import type { ProjectFinding } from '../../entities/project/project-draft'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { CheckList } from './check-list'

afterEach(cleanup)

const finding = (field: string, locale: 'it' | 'de'): ProjectFinding => ({
  rule: 'project-problem-title',
  severity: 'block',
  collection: 'project',
  key: 'expo',
  field,
  locale,
  message: '',
})

test('a block on a marked field of this locale leads to it; others are lines', async () => {
  const onReachField = vi.fn()
  renderAtPath(
    <CheckList
      findings={[finding('problemTitle', 'it'), finding('problemTitle', 'de')]}
      locale="it"
      onReachField={onReachField}
    />,
    '/cms/progetti/expo',
    new QueryClient(),
  )

  const rows = await screen.findAllByText('Manca il titolo del problema')
  fireEvent.click(rows[0] ?? document.body)
  expect(onReachField).toHaveBeenCalledExactlyOnceWith('problemTitle')
  expect(screen.getAllByRole('button')).toHaveLength(1)
})
