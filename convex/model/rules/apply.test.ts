import { expect, test } from 'vitest'

import { applyRuleSettings, type RuleSettings } from './apply'

const PLACEHOLDER = {
  rule: 'placeholder',
  severity: 'block',
  field: 'subtitle',
  locale: 'it',
  message: 'Placeholder',
} as const

test('without saved choices every check keeps its default severity', () => {
  const coverage = {
    ...PLACEHOLDER,
    rule: 'translation-coverage',
    severity: 'block',
  } as const

  expect(applyRuleSettings([PLACEHOLDER, coverage], new Map())).toEqual([
    PLACEHOLDER,
    { ...coverage, severity: 'warn' },
  ])
})

test('a check turned off drops its findings; a chosen severity replaces the default', () => {
  const settings: RuleSettings = new Map([
    ['placeholder', { isEnabled: false, severity: 'block' }],
    ['image-weight', { isEnabled: true, severity: 'block' }],
  ])
  const heavyImage = {
    ...PLACEHOLDER,
    rule: 'image-weight',
    severity: 'warn',
  } as const

  expect(applyRuleSettings([PLACEHOLDER, heavyImage], settings)).toEqual([
    { ...heavyImage, severity: 'block' },
  ])
})

test('always-on and structural findings ignore every setting', () => {
  const numeral = { ...PLACEHOLDER, rule: 'free-numeral' } as const
  const slug = { ...PLACEHOLDER, rule: 'note-slug' } as const

  expect(applyRuleSettings([numeral, slug], new Map())).toEqual([numeral, slug])
})
