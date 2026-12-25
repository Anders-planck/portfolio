// @vitest-environment happy-dom
import { QueryClient } from '@tanstack/react-query'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { api } from '../../../convex/_generated/api'
import {
  projectChecksQueryOptions,
  type ProjectFinding,
} from '../../entities/project/project-draft'
import { convexQueryOptions } from '../../shared/convex/convex-query-options'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { useChecksSection } from './use-checks-section'

afterEach(cleanup)

function Checks({ onReachField }: { onReachField: (field: string) => void }) {
  const { summary, panelBadge, fields } = useChecksSection({
    projectKey: 'expo',
    locale: 'it',
    onReachField,
    isPublishDisabled: false,
    onPublish: () => Promise.resolve(),
    notice: null,
  })
  return (
    <>
      <p>{summary}</p>
      {panelBadge}
      {fields}
    </>
  )
}

function renderChecks(findings: ProjectFinding[], onReachField = vi.fn()) {
  const queryClient = new QueryClient()
  queryClient.setQueryData(projectChecksQueryOptions('expo').queryKey, findings)
  queryClient.setQueryData(
    convexQueryOptions(api.rules.getRulesOverview, {}).queryKey,
    {
      reservedTermCount: 0,
      checks: [
        { kind: 'always-on', key: 'metric-numbers' },
        {
          kind: 'configurable',
          key: 'placeholder',
          isEnabled: false,
          severity: 'block',
        },
        {
          kind: 'configurable',
          key: 'project-ai-section',
          isEnabled: true,
          severity: 'block',
        },
      ],
    },
  )
  return renderAtPath(
    <Checks onReachField={onReachField} />,
    '/cms/progetti/expo',
    queryClient,
  )
}

test('a draft that breaks no rule lists what passes, of the checks that are on', async () => {
  renderChecks([])

  expect(await screen.findByText('Nessun blocco, nessun avviso')).toBeDefined()
  expect(screen.getByText('Ogni numero ha una fonte')).toBeDefined()
  expect(screen.getByText('Sezione AI compilata')).toBeDefined()
  expect(screen.queryByText('Nessun segnaposto')).toBeNull()
})

test('a finding names the field in the owner’s words and the locale', async () => {
  renderChecks([
    {
      collection: 'project',
      key: 'expo',
      rule: 'project-ai-section',
      severity: 'block',
      field: 'aiDev',
      locale: 'en',
      message: 'The AI section is empty',
    },
  ])

  expect(
    await screen.findByText(
      'Blocca la pubblicazione · AI nello sviluppo · inglese',
    ),
  ).toBeDefined()
  // The summary and the badge.
  expect(screen.getAllByText('1 blocco')).toHaveLength(2)
  expect(screen.queryByText('Sezione AI compilata')).toBeNull()
})

test('one warning is counted in the singular', async () => {
  renderChecks([
    {
      collection: 'project',
      key: 'expo',
      rule: 'translation-coverage',
      severity: 'warn',
      field: 'title',
      locale: null,
      message: 'missing',
    },
  ])

  expect(await screen.findByText('Un avviso, nessun blocco')).toBeDefined()
})

test('a finding inside a list is named by its item, never by its key', async () => {
  const finding = {
    collection: 'project',
    key: 'expo',
    rule: 'free-numeral',
    severity: 'block',
    locale: null,
    message: 'x',
  } as const
  renderChecks([
    { ...finding, field: 'stats.1.value' },
    { ...finding, field: 'limits.0' },
    { ...finding, field: 'unnamed field' },
  ])

  const where = (label: string) =>
    `Blocca la pubblicazione · ${label} · tutte le lingue`
  expect(await screen.findByText(where('Numero 2, valore'))).toBeDefined()
  expect(screen.getByText(where('Limite 1'))).toBeDefined()
  expect(screen.getByText(where('Altro campo'))).toBeDefined()
})

test('a block on a field of the locale being edited leads to that field; one in another locale stays a line', async () => {
  const finding = {
    collection: 'project',
    key: 'expo',
    rule: 'project-problem-title',
    severity: 'block',
    field: 'problemTitle',
    message: 'x',
  } as const
  const onReachField = vi.fn()
  renderChecks(
    [
      { ...finding, locale: 'it' },
      { ...finding, locale: 'de' },
    ],
    onReachField,
  )

  const [italian, german] = await screen.findAllByText(
    'Manca il titolo del problema',
  )
  fireEvent.click(italian?.closest('button') ?? document.body)

  expect(onReachField).toHaveBeenCalledWith('problemTitle')
  expect(german?.closest('button')).toBeNull()
})
