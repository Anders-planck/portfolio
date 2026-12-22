import { expect, test } from 'vitest'

import { parseNoteMarkdown } from './markdown'
import { renderNoteBody } from './render'

const BODY = [
  '## Prima',
  '## Seconda parte {toc="Due" numbered="true"}',
  '## Terza parte {numbered="true"}',
  ':::case{title="Il caso intero" toc="Il caso"}\nTesto.\n:::',
  '## Download {{m:downloads}}',
].join('\n\n')

test('numbers the headings that ask, and names them shortly in the Outline', () => {
  const { blocks, outline } = renderNoteBody(parseNoteMarkdown(BODY).blocks, {
    metrics: new Map(),
    figures: new Map(),
    locale: 'it',
    style: 'compact',
  })

  expect(outline.map(({ id, label }) => [id, label])).toEqual([
    ['prima', 'Prima'],
    ['seconda-parte', '1 · Due'],
    ['terza-parte', '2 · Terza parte'],
    ['il-caso-intero', 'Il caso'],
    [outline[4]?.id, expect.stringMatching(/^Download /)],
  ])
  expect(blocks[1]).toMatchObject({
    inlines: [{ text: '1 · Seconda parte' }],
  })
})
