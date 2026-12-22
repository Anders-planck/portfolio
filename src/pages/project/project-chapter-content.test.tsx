// @vitest-environment happy-dom
import { cleanup, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { READY_PROJECT } from '../../entities/project/project.fixture'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import {
  AiContent,
  ArchitectureContent,
  LimitsContent,
  ProblemContent,
} from './project-chapter-content'
import { NextContent } from './project-next-content'
import { PROJECT_PAGE_COPY } from './project-page-copy'

afterEach(cleanup)

const COPY = PROJECT_PAGE_COPY.it

test('the problem is its copy', async () => {
  renderAtPath(<ProblemContent project={READY_PROJECT} />, '/lavori/expo')

  expect(
    await screen.findByText(
      'Serviva un modulo con la stessa API su iOS e Android.',
    ),
  ).toBeDefined()
})

test('the architecture lists its steps in order, with the note after', async () => {
  renderAtPath(<ArchitectureContent project={READY_PROJECT} />, '/lavori/expo')

  const steps = await screen.findAllByRole('listitem')
  expect(steps.map((step) => step.textContent)).toEqual([
    'Modulo nativo Un modulo per ogni sistema.',
    '↓API TypeScript Una sola API.',
  ])
  expect(screen.getByText('Nessun fallback in chiaro.')).toBeDefined()
})

test('the AI chapter tells the product and the development parts', async () => {
  renderAtPath(
    <AiContent project={READY_PROJECT} copy={COPY} />,
    '/lavori/expo',
  )

  expect(await screen.findByText('Nessuna AI nel prodotto.')).toBeDefined()
  expect(screen.getByText('Revisione del codice nativo.')).toBeDefined()
})

test('a reserved project says the product part is not told', async () => {
  renderAtPath(
    <AiContent project={{ ...READY_PROJECT, aiProduct: null }} copy={COPY} />,
    '/lavori/expo',
  )

  expect(await screen.findByText(COPY.aiProductReserved)).toBeDefined()
})

test('the limits come with what was learned, shown only when written', async () => {
  renderAtPath(
    <LimitsContent project={READY_PROJECT} copy={COPY} />,
    '/lavori/expo',
  )

  expect(await screen.findByText('Solo Expo.')).toBeDefined()
  expect(screen.getByText('Le API native cambiano.')).toBeDefined()
})

test('without a learned part the heading is not shown', async () => {
  renderAtPath(
    <LimitsContent project={{ ...READY_PROJECT, learned: [] }} copy={COPY} />,
    '/lavori/expo',
  )

  await screen.findByText('Solo Expo.')
  expect(screen.queryByText(COPY.learned)).toBeNull()
})

test('the last chapter opens the next project and goes back to Lavori', async () => {
  renderAtPath(
    <NextContent project={READY_PROJECT} locale="it" copy={COPY} />,
    '/lavori/expo',
  )

  expect(
    (
      await screen.findByRole('link', { name: 'Apri Ordini da QR →' })
    ).getAttribute('href'),
  ).toBe('/lavori/pizzeria')
  expect(
    screen.getByRole('link', { name: /Lavoro precedente: SDK e-receipts/ }),
  ).toBeDefined()
  expect(
    screen.getByRole('link', { name: 'Tutti i lavori' }).getAttribute('href'),
  ).toBe('/lavori')
})

test('the last box wears the colour the project gives it', async () => {
  renderAtPath(
    <ArchitectureContent
      project={{ ...READY_PROJECT, lastStepColorToken: 'orange' }}
    />,
    '/lavori/expo',
  )

  const steps = await screen.findAllByRole('listitem')

  expect(steps.at(-1)?.innerHTML).toContain('bg-orange-subtle')
  expect(steps[0]?.innerHTML).not.toContain('bg-orange-subtle')
})
