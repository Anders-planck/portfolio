import { expect, test } from 'vitest'

import { mergeDocumentEdits } from './document-edit'

interface Fields {
  name: string
  isAvailable: boolean
}
interface Content {
  subtitle: string
  titleLine1: string
}

test('a later edit of the same field wins; other fields are kept', () => {
  expect(
    mergeDocumentEdits<Fields, Content>(
      { content: { subtitle: 'Prima', titleLine1: 'Software' } },
      { content: { subtitle: 'Dopo' } },
    ),
  ).toEqual({ content: { subtitle: 'Dopo', titleLine1: 'Software' } })
})

test('shared fields and locale content merge side by side', () => {
  expect(
    mergeDocumentEdits<Fields, Content>(
      { fields: { name: 'Anders' } },
      { content: { subtitle: 'Ciao' } },
    ),
  ).toEqual({ fields: { name: 'Anders' }, content: { subtitle: 'Ciao' } })
})

test('a shared-field edit adds no locale content', () => {
  expect(
    mergeDocumentEdits<Fields, Content>(null, {
      fields: { isAvailable: true },
    }),
  ).toEqual({ fields: { isAvailable: true } })
})
