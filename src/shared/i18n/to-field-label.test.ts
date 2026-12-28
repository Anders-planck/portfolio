import { expect, test } from 'vitest'

import { toFieldLabel } from './to-field-label'

test('a plain field has its Italian name', () => {
  expect(toFieldLabel('title')).toBe('Titolo')
  expect(toFieldLabel('summary')).toBe('Sommario')
})

test('a list entry counts from one and a keyed entry keeps its key', () => {
  expect(toFieldLabel('stats.0.label')).toBe('Numero · 1 · Etichetta')
  expect(toFieldLabel('chapters.hero.title')).toBe('Capitolo · Hero · Titolo')
})

test('a chapter has the number Pagine gives it, from 00', () => {
  expect(toFieldLabel('chapters.2.title')).toBe('Capitolo · 02 · Titolo')
})

test('a word with no name is shown as it is', () => {
  expect(toFieldLabel('mystery')).toBe('mystery')
})
