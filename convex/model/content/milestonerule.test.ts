import { expect, test } from 'vitest'

import { createMilestone, createScene } from '../home/home.fixture'
import { milestoneFaceRule, milestoneNameRule } from './milestonerule'
import { toRuleContext } from './rulecontext.fixture'

const WHEN = { year: 2026, month: 3 }

test('a step with no title or short name in Italian does not publish', () => {
  const blank = {
    ...createMilestone('vuota', WHEN),
    content: [],
  }

  expect(milestoneNameRule(blank)).toMatchObject([
    { rule: 'milestone-name', severity: 'block', field: 'title', locale: 'it' },
    {
      rule: 'milestone-name',
      severity: 'block',
      field: 'faceLabel',
      locale: 'it',
    },
  ])
})

test('a step whose Italian title is blank is refused even if another locale has one', () => {
  const step = createMilestone('x', WHEN, {
    content: { title: '  ', faceLabel: 'X' },
  })
  const english = { ...step.content[0], locale: 'en' as const, title: 'Role' }
  if (english.faceLabel === undefined) {
    throw new Error('the fixture has a short name')
  }

  expect(
    milestoneNameRule({ ...step, content: [...step.content, english] }),
  ).toMatchObject([{ field: 'title', locale: 'it' }])
})

test('a named step passes, and so does any other collection', () => {
  const step = createMilestone('ok', WHEN, {
    content: { title: 'Ruolo', faceLabel: 'Ruolo' },
  })

  expect(milestoneNameRule(step)).toEqual([])
  expect(milestoneNameRule(createScene())).toEqual([])
})

test('a step on a face another live step wears is warned, never blocked', () => {
  const step = createMilestone('a', WHEN, { faceNumber: 2 })
  const context = toRuleContext({
    milestoneFaces: new Map([
      ['a', 2],
      ['b', 2],
      ['c', 3],
    ]),
  })

  expect(milestoneFaceRule(step, context)).toMatchObject([
    {
      rule: 'milestone-face',
      severity: 'warn',
      field: 'faceNumber',
      locale: null,
    },
  ])
})

test('a step alone on its face passes', () => {
  const step = createMilestone('a', WHEN, { faceNumber: 2 })
  const context = toRuleContext({
    milestoneFaces: new Map([
      ['a', 2],
      ['c', 3],
    ]),
  })

  expect(milestoneFaceRule(step, context)).toEqual([])
})
