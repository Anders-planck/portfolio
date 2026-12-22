// @vitest-environment happy-dom
import { cleanup, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { ProjectLinks } from './project-links'
import { PROJECT_PAGE_COPY } from './project-page-copy'

afterEach(cleanup)

const { links: words } = PROJECT_PAGE_COPY.it

async function readAddresses(links: {
  live: string | null
  npm: string | null
  repo: string | null
}) {
  renderAtPath(
    <ProjectLinks links={links} copy={PROJECT_PAGE_COPY.it} />,
    '/lavori/sdk',
  )
  const shown = await screen.findAllByRole('link')
  return shown.map((link) => link.getAttribute('href'))
}

test('the links come as live site, package, repository', async () => {
  expect(
    await readAddresses({
      repo: 'https://r.test',
      npm: 'https://n.test',
      live: 'https://l.test',
    }),
  ).toEqual(['https://l.test', 'https://n.test', 'https://r.test'])
  expect(screen.getByRole('navigation', { name: words.label })).toBeDefined()
})

test('a missing link leaves the others in their order', async () => {
  expect(
    await readAddresses({
      repo: 'https://r.test',
      npm: null,
      live: 'https://l.test',
    }),
  ).toEqual(['https://l.test', 'https://r.test'])
})
