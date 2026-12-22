// @vitest-environment happy-dom
import { cleanup, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import {
  READY_PROJECT,
  toRenderedText,
} from '../../entities/project/project.fixture'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { ProjectOpening, ProjectTag } from './project-opening'
import { PROJECT_PAGE_COPY } from './project-page-copy'

afterEach(cleanup)

function renderOpening(project = READY_PROJECT) {
  return renderAtPath(
    <ProjectOpening
      project={project}
      locale="it"
      copy={PROJECT_PAGE_COPY.it}
    />,
    '/lavori/expo',
  )
}

test('the opening shows the subtitle', async () => {
  renderOpening()

  expect(
    await screen.findByText('Un modulo Expo con certificato client.'),
  ).toBeDefined()
})

test('a figure shows its value and when it was checked', async () => {
  renderOpening()

  expect(await screen.findByText('2.150')).toBeDefined()
  expect(screen.getByText(/verificato il/)).toBeDefined()
})

test('only the links the project has are shown', async () => {
  renderOpening()

  expect(
    (await screen.findByRole('link', { name: 'Repository' })).getAttribute(
      'href',
    ),
  ).toBe('https://github.com/example/expo-mtls')
  expect(screen.getByRole('link', { name: 'Pacchetto npm' })).toBeDefined()
  expect(screen.queryByRole('link', { name: 'Sito online' })).toBeNull()
})

test('a reserved project shows no links', async () => {
  renderOpening({
    ...READY_PROJECT,
    isReserved: true,
    links: { repo: null, npm: null, live: null },
  })

  expect(
    await screen.findByText('Un modulo Expo con certificato client.'),
  ).toBeDefined()
  expect(
    screen.queryByRole('navigation', { name: 'Link del progetto' }),
  ).toBeNull()
})

test('the tag names the kind with the organisation, and when', async () => {
  renderAtPath(
    <ProjectTag
      project={READY_PROJECT}
      locale="it"
      copy={PROJECT_PAGE_COPY.it}
    />,
    '/lavori/expo',
  )

  expect(await screen.findByText(/^Open source/)).toBeDefined()
  expect(screen.getByText(/2025/)).toBeDefined()
})

test('the source and its date make one line, and "when" may be written', async () => {
  renderOpening({
    ...READY_PROJECT,
    sourceText: toRenderedText('Fonti: npm'),
  })

  expect(await screen.findByText(/^Fonti: npm, al .+\.$/)).toBeDefined()
})

test('the tag wears its own colour and its own words when the project has them', async () => {
  renderAtPath(
    <ProjectTag
      project={{
        ...READY_PROJECT,
        tagColorToken: 'neutral',
        whenText: toRenderedText('da sempre'),
      }}
      locale="it"
      copy={PROJECT_PAGE_COPY.it}
    />,
    '/lavori/expo',
  )

  expect(await screen.findByText('da sempre')).toBeDefined()
  expect(screen.getByText(/open source/i).className).toContain('bg-neutral')
})

const words = (label: string, value: string) => ({
  label: toRenderedText(label),
  value: toRenderedText(value),
})

test('without a figure that is a number there is no card and no source', async () => {
  renderOpening({
    ...READY_PROJECT,
    sourceText: toRenderedText('Fonte: GitHub'),
    stats: [words('Ripetizione', 'FSRS')],
  })

  await screen.findByText('Un modulo Expo con certificato client.')
  expect(screen.queryByText('FSRS')).toBeNull()
  expect(screen.queryByText(/Fonte: GitHub/)).toBeNull()
})

test('a number leads the card, wherever it stands in the list', async () => {
  renderOpening({
    ...READY_PROJECT,
    stats: [words('CI', 'su ogni PR'), ...READY_PROJECT.stats],
  })

  const figures = await screen.findByLabelText(PROJECT_PAGE_COPY.it.statsLabel)
  expect(figures.firstElementChild?.textContent).toContain('2.150')
})

test('the lead figure is divided only from the figures under it', async () => {
  renderOpening()

  const figures = await screen.findByLabelText(PROJECT_PAGE_COPY.it.statsLabel)
  expect(figures.children).toHaveLength(1)
  expect(figures.firstElementChild?.classList.contains('border-b')).toBe(false)
})
