import { expect, test } from 'vitest'

import { toSitePageCopy } from './sitepagecopy'
import { toProjectSnapshot } from './sitepagecopy.fixture'

test('a page’s SEO is written from what its projects say, reserved ones aside', () => {
  const projects = [
    toProjectSnapshot({ title: 'Bussola', subtitle: 'Orientarsi' }),
    toProjectSnapshot({ title: 'Segreto', visibility: 'reserved' }),
    toProjectSnapshot({ title: 'Nascosto', isHidden: true }),
  ]
  expect(toSitePageCopy('projects', projects, 'en')).toBe('Bussola\nOrientarsi')
})

test('a template and the 404 have no copy of their own', () => {
  expect(toSitePageCopy('notFound', [], 'it')).toBe('')
})
