// @vitest-environment happy-dom
import { cleanup, fireEvent, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { afterEach, expect, test, vi } from 'vitest'

import { READY_PROJECT } from '../../entities/project/project.fixture'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { AiContent } from './project-ai'
import { ArchitectureContent } from './project-architecture'
import { LimitsContent, ProblemContent } from './project-chapter-content'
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

function renderArchitecture(
  props: Partial<ComponentProps<typeof ArchitectureContent>> = {},
) {
  return renderAtPath(
    <ArchitectureContent
      project={READY_PROJECT}
      activeIndex={undefined}
      onPoint={vi.fn()}
      {...props}
    />,
    '/lavori/expo',
  )
}

test('the architecture lists its steps in order, with the note after', async () => {
  renderArchitecture()

  const steps = await screen.findAllByRole('listitem')
  expect(steps.map((step) => step.textContent)).toEqual([
    // The number is the phone's, beside its still stack (hidden from AT).
    '01Modulo nativoUn modulo per ogni sistema.',
    '02API TypeScriptUna sola API.',
  ])
  expect(screen.getByText('Nessun fallback in chiaro.')).toBeDefined()
})

test('focusing a row points at its layer, as hovering it does', async () => {
  const onPoint = vi.fn()
  renderArchitecture({ onPoint })
  const [first, second] = await screen.findAllByRole('listitem')
  if (first === undefined || second === undefined) {
    throw new Error('the architecture lost its rows')
  }

  fireEvent.focus(second)
  expect(onPoint).toHaveBeenLastCalledWith(1)
  fireEvent.blur(second)
  expect(onPoint).toHaveBeenLastCalledWith(undefined)
  fireEvent.mouseEnter(first)
  expect(onPoint).toHaveBeenLastCalledWith(0)
  expect(first.getAttribute('tabindex')).toBe('0')
})

test('the AI chapter gives the share, its two figures, and both parts', async () => {
  renderAtPath(
    <AiContent project={READY_PROJECT} locale="it" copy={COPY} />,
    '/lavori/expo',
  )

  expect(await screen.findByText('6%')).toBeDefined()
  expect(screen.getByText('9 / 157')).toBeDefined()
  expect(screen.getByText('dei commit con Claude Code')).toBeDefined()
  expect(screen.getByText('Nessuna AI nel prodotto.')).toBeDefined()
  expect(screen.getByText('Revisione del codice nativo.')).toBeDefined()
})

test('without both readings there is no percentage and no bar', async () => {
  renderAtPath(
    <AiContent
      project={{ ...READY_PROJECT, aiShare: null }}
      locale="it"
      copy={COPY}
    />,
    '/lavori/expo',
  )

  expect(await screen.findByText(COPY.aiInDevelopment)).toBeDefined()
  expect(screen.queryByText(/%/)).toBeNull()
})

test('a reserved project tells its method only', async () => {
  renderAtPath(
    <AiContent
      project={{ ...READY_PROJECT, aiProduct: null }}
      locale="it"
      copy={COPY}
    />,
    '/lavori/expo',
  )

  expect(await screen.findByText(COPY.aiInDevelopment)).toBeDefined()
  expect(screen.queryByText(COPY.aiInProduct)).toBeNull()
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
    (await screen.findByRole('link', { name: COPY.openNext })).getAttribute(
      'href',
    ),
  ).toBe('/lavori/pizzeria')
  expect(
    screen.getByRole('link', { name: /Precedente SDK e-receipts/ }),
  ).toBeDefined()
  // One closing for the desktop and one for the phone, the other hidden.
  expect(
    screen
      .getAllByRole('link', { name: 'Tutti i lavori' })
      .map((link) => link.getAttribute('href')),
  ).toEqual(['/lavori', '/lavori'])
  expect(
    screen.getByRole('link', { name: 'Precedente: SDK e-receipts' }),
  ).toBeDefined()
})

test('the last row wears the colour the project gives it', async () => {
  renderArchitecture({
    project: { ...READY_PROJECT, lastStepColorToken: 'orange' },
  })

  const steps = await screen.findAllByRole('listitem')

  expect(steps.at(-1)?.innerHTML).toContain('bg-orange-subtle')
  expect(steps[0]?.innerHTML).not.toContain('bg-orange-subtle')
})
