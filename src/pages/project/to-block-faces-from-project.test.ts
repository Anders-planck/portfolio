import { expect, test } from 'vitest'

import {
  toBlockFacesFromProject,
  toFaceCodeFromTitle,
} from './to-block-faces-from-project'

test('the first face wears the project colour, the others the fixed ones', () => {
  const faces = toBlockFacesFromProject({
    faceLabels: ['Problema', 'Architettura', 'AI', 'Limiti'],
    code: 'EXPO',
    colorToken: 'teal',
  })

  expect(faces.map((face) => [face.label, face.colorToken])).toEqual([
    ['Problema', 'teal'],
    ['Architettura', 'surface'],
    ['AI', 'accent'],
    ['Limiti', 'yellow'],
  ])
  expect(faces.every((face) => face.detail === 'EXPO')).toBe(true)
})

test('the face code is the first word of the title in capitals', () => {
  expect(toFaceCodeFromTitle('Expo Mutual TLS')).toBe('EXPO')
  expect(toFaceCodeFromTitle('')).toBe('')
})
