import { expect, test } from 'vitest'

import {
  findFaceLabel,
  isFaceLabelTooLong,
  toDraftEditFromSceneEdit,
} from './scene-draft'

test('a settings edit becomes the fields of the Home scene document', () => {
  expect(toDraftEditFromSceneEdit({ fields: { size: 'large' } }, 'it')).toEqual(
    { collection: 'scene', key: 'home', fields: { size: 'large' } },
  )
})

test('a face label edit becomes the locale edit of the Home scene document', () => {
  const faces = [{ faceKey: 'frontend', label: 'Interfacce' }]
  expect(toDraftEditFromSceneEdit({ content: { faces } }, 'de')).toEqual({
    collection: 'scene',
    key: 'home',
    localeEdit: { locale: 'de', content: { faces } },
  })
})

test('a face with no label in the locale reads empty', () => {
  expect(
    findFaceLabel({ faces: [{ faceKey: 'ai', label: 'AI' }] }, 'frontend'),
  ).toBe('')
})

test('a face label is too long past its limit, not at it', () => {
  expect(isFaceLabelTooLong('Backend distribuito e cl', 24)).toBe(false)
  expect(isFaceLabelTooLong('Backend distribuito e clo', 24)).toBe(true)
})
