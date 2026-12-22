import { expect, test } from 'vitest'

import { toPersonScripts } from './to-person-scripts'

const PERSON = {
  name: 'Ada Rossi',
  links: [
    { label: 'GitHub', href: 'https://github.com/ada' },
    { label: 'Email', href: 'mailto:ada@example.test' },
  ],
}

function readData(person: typeof PERSON) {
  const [script] = toPersonScripts(person, 'https://ada.test')
  return JSON.parse(script?.children ?? '') as unknown
}

test('the Person data holds only what the published Profile says', () => {
  expect(readData(PERSON)).toEqual({
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: 'Ada Rossi',
    url: 'https://ada.test',
    sameAs: ['https://github.com/ada'],
  })
})

test('a name can never close the script tag', () => {
  const [script] = toPersonScripts(
    { name: '</script>', links: [] },
    'https://ada.test',
  )
  expect(script?.children).not.toContain('<')
})

test('without a published name there is no Person', () => {
  expect(toPersonScripts(null, 'https://ada.test')).toEqual([])
  expect(toPersonScripts({ name: ' ', links: [] }, 'https://ada.test')).toEqual(
    [],
  )
})
