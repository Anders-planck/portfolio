import { expect, test } from 'vitest'

import { MESSAGES_IT } from '../../shared/i18n/messages-it'
import { isInSection, toSectionLabel, toVisibleSections } from './site-sections'

test.each([
  ['/lavori', true],
  ['/lavori/bussola', true],
  ['/lavori-vecchi', false],
  ['/note', false],
  ['/', false],
])('%s is in Lavori: %s', (pathname, isInWork) => {
  expect(isInSection(pathname, '/lavori')).toBe(isInWork)
})

test('the owner’s word names a section, else the built-in one', () => {
  const labels = { projects: 'Progetti', notes: ' ', careerPath: '' }
  const names = toVisibleSections(['projects', 'notes']).map((section) =>
    toSectionLabel(section, labels, MESSAGES_IT.navigation),
  )
  expect(names).toEqual(['Progetti', 'Note'])
})
