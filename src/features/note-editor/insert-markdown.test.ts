import { expect, test } from 'vitest'

import { insertMarkdown } from './insert-markdown'

test('a line tool prefixes every selected line', () => {
  expect(insertMarkdown('uno\ndue\ntre', { start: 1, end: 5 }, 'list')).toEqual(
    { body: '- uno\n- due\ntre', caret: 11 },
  )
  expect(insertMarkdown('', { start: 0, end: 0 }, 'h2').body).toBe('## ')
})

test('a block around text holds the selection, on its own lines', () => {
  expect(
    insertMarkdown('Prima.\nIl caso.', { start: 7, end: 15 }, 'case').body,
  ).toBe('Prima.\n\n:::case{title=""}\nIl caso.\n:::')
  expect(insertMarkdown('x', { start: 0, end: 1 }, 'code').body).toBe(
    '```\nx\n```',
  )
})

test('a number or an image never replaces the selected text', () => {
  expect(
    insertMarkdown('Uno.\n\nDue.', { start: 0, end: 4 }, 'metric').body,
  ).toBe('Uno.\n\n::metric[etichetta]{key=""}\n\nDue.')
})
