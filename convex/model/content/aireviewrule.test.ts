import { expect, test } from 'vitest'

import { unreviewedAiRule } from './aireviewrule'
import {
  FIGURE_IMAGE,
  FIGURE_MEDIA_ID,
  toContextWithFigure,
  toNoteWithFigure,
} from './mediachecks.fixture'
import { toRuleContext } from './rulecontext.fixture'

test('reviewed alt passes', () => {
  expect(
    unreviewedAiRule(toNoteWithFigure(['it']), toContextWithFigure()),
  ).toEqual([])
})

test('alt the AI wrote blocks in the locales that show the image', () => {
  const context = toContextWithFigure({
    altByLocale: new Map([
      ['it', 'La chat'],
      ['en', 'The chat'],
    ]),
    unreviewedAltLocales: new Set(['en']),
  })

  expect(unreviewedAiRule(toNoteWithFigure(['it', 'en']), context)).toEqual([
    {
      rule: 'unreviewed-ai',
      severity: 'block',
      field: 'body',
      locale: 'en',
      message: 'AI-written text nobody reviewed yet',
    },
  ])
  expect(unreviewedAiRule(toNoteWithFigure(['it']), context)).toEqual([])
})

test('an unreviewed field of this document blocks; one of another does not', () => {
  const context = toRuleContext({
    media: new Map([[FIGURE_MEDIA_ID, FIGURE_IMAGE]]),
    unreviewedAiFields: [
      {
        collection: 'note',
        key: 'figure-note',
        field: 'summary',
        locale: 'fr',
      },
      { collection: 'note', key: 'other-note', field: 'title', locale: 'it' },
    ],
  })

  expect(unreviewedAiRule(toNoteWithFigure(['it']), context)).toMatchObject([
    { rule: 'unreviewed-ai', field: 'summary', locale: 'fr' },
  ])
})
