// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { expect, test, vi } from 'vitest'

import {
  projectChecksQueryOptions,
  type ProjectFinding,
} from '../../entities/project/project-draft'
import { useFieldMarks } from './use-field-marks'

const block = (rule: string, field: string): ProjectFinding => ({
  collection: 'project',
  key: 'expo',
  rule,
  severity: 'block',
  field,
  locale: 'it',
  message: 'x',
})

function renderMarks(findings: ProjectFinding[], onOpenChange = vi.fn()) {
  const queryClient = new QueryClient()
  queryClient.setQueryData(projectChecksQueryOptions('expo').queryKey, findings)
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  return renderHook(
    () => useFieldMarks({ projectKey: 'expo', locale: 'it', onOpenChange }),
    { wrapper },
  )
}

test('a field says its first block, in its own words or the rule’s', () => {
  const { result } = renderMarks([
    block('project-problem-title', 'problemTitle'),
    block('placeholder', 'problemTitle'),
    block('placeholder', 'problem'),
  ])

  expect(result.current.fieldErrors).toEqual({
    problemTitle:
      'Manca il titolo del problema: senza, il progetto non si pubblica.',
    problem: 'C’è un segnaposto tra parentesi quadre: scrivi il testo vero.',
  })
})

test('reaching a field opens its section; opening another lets it go', () => {
  const onOpenChange = vi.fn()
  const { result } = renderMarks([], onOpenChange)

  act(() => {
    result.current.reachField('problemTitle')
  })
  expect(onOpenChange).toHaveBeenLastCalledWith('problem')
  expect(result.current.reachedField).toBe('problemTitle')

  act(() => {
    result.current.openSection('ai')
  })
  expect(onOpenChange).toHaveBeenLastCalledWith('ai')
  expect(result.current.reachedField).toBeNull()
})
