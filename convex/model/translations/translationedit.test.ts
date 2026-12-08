import { describe, expect, test } from 'vitest'

import { EMPTY_PROJECT_CONTENT_FIELDS } from '../content/project'
import { createPage, createProject } from '../home/home.fixture'
import { toTranslationEdit } from './translationedit'

describe('toTranslationEdit', () => {
  test('a project edit holds only the top-level field that changed', () => {
    const project = createProject('bussola', 1)
    project.content.push({
      ...EMPTY_PROJECT_CONTENT_FIELDS,
      locale: 'en',
      title: 'Compass',
      line: 'A line',
    })
    expect(toTranslationEdit(project, 'en', 'title', 'Bussola EN')).toEqual({
      collection: 'project',
      content: { title: 'Bussola EN' },
    })
  })

  test('a locale with no record yet starts from empty values for the others', () => {
    const edit = toTranslationEdit(
      createProject('bussola', 1),
      'fr',
      'line',
      'Une ligne',
    )
    expect(edit).toEqual({
      collection: 'project',
      content: { line: 'Une ligne' },
    })
  })

  test('a page edit keeps the other chapters of the locale as they are', () => {
    const page = createPage([
      { key: 'one', source: 'page' },
      { key: 'two', source: 'page' },
    ])
    const edit = toTranslationEdit(page, 'fr', 'chapters.two.title', 'Deux')
    expect(edit?.collection).toBe('page')
    expect(
      edit?.collection === 'page'
        ? (edit.content.chapters ?? []).map(({ chapterKey, title }) => [
            chapterKey,
            title,
          ])
        : null,
    ).toEqual([['two', 'Deux']])
  })

  test('a field the Italian does not have gives no edit', () => {
    expect(
      toTranslationEdit(createProject('bussola', 1), 'en', 'nope', 'x'),
    ).toBeNull()
  })
})
