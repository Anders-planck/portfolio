import { expect, test } from 'vitest'

import { toRuleContext } from '../content/rulecontext.fixture'
import { noteRule } from './noterule'

test('an empty Italian summary blocks the publish', () => {
  const findings = noteRule(
    {
      collection: 'note',
      key: 'note-a',
      fields: { slug: 'review-agenti', topic: 'ai', linkedProjectKeys: [] },
      content: [
        {
          locale: 'it',
          title: 'Titolo',
          summary: ' ',
          body: 'Testo.',
          seoSlug: '',
        },
      ],
    },
    toRuleContext({ noteCount: 1 }),
  )

  expect(findings).toContainEqual(
    expect.objectContaining({
      severity: 'block',
      field: 'summary',
      locale: 'it',
    }),
  )
})
