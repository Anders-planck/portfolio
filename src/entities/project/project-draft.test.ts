import { expect, test } from 'vitest'

import { toDraftEditFromProjectEdit } from './project-draft'

test('shared fields are saved on the project, copy on the locale on screen', () => {
  expect(
    toDraftEditFromProjectEdit(
      'expo',
      { fields: { isHidden: true }, content: { title: 'Titolo' } },
      'fr',
    ),
  ).toEqual({
    collection: 'project',
    key: 'expo',
    fields: { isHidden: true },
    localeEdit: { locale: 'fr', content: { title: 'Titolo' } },
  })
})

test('an edit of one part leaves the other out, so no empty record is made', () => {
  expect(
    toDraftEditFromProjectEdit('expo', { fields: { order: 2 } }, 'it'),
  ).toEqual({ collection: 'project', key: 'expo', fields: { order: 2 } })
  expect(
    toDraftEditFromProjectEdit('expo', { content: { line: 'Riga' } }, 'it'),
  ).toEqual({
    collection: 'project',
    key: 'expo',
    localeEdit: { locale: 'it', content: { line: 'Riga' } },
  })
})
