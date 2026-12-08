import { describe, expect, test } from 'vitest'

import { createPage, createProject, createScene } from '../home/home.fixture'
import { toTranslationFields } from './fields'

describe('toTranslationFields', () => {
  test('lists the written copy of a locale with its field path', () => {
    const project = createProject('bussola', 1)
    expect(
      toTranslationFields(project, 'it').filter(({ text }) => text !== ''),
    ).toEqual([
      { field: 'title', text: 'Project bussola' },
      { field: 'line', text: 'Line bussola' },
    ])
  })

  test('names a chapter by its key and a face by its key, not by position', () => {
    const page = createPage([{ key: 'hero', source: 'page' }])
    expect(toTranslationFields(page, 'it').map(({ field }) => field)).toContain(
      'chapters.hero.title',
    )
    expect(
      toTranslationFields(
        createScene([{ key: 'front', projectKey: null }]),
        'it',
      ),
    ).toEqual([{ field: 'faces.front.label', text: 'Face front' }])
  })

  test('a locale with no record has no fields', () => {
    expect(toTranslationFields(createProject('bussola', 1), 'fr')).toEqual([])
  })

  test('a note body is one field holding the whole Markdown', () => {
    const body = '## Titolo\n\nUn paragrafo.\n\nUn altro paragrafo.'
    expect(
      toTranslationFields(
        {
          collection: 'note',
          key: 'review-agenti',
          fields: { slug: 'review', topic: 'ai', linkedProjectKeys: [] },
          content: [
            {
              locale: 'it',
              title: 'Review',
              summary: 'Sintesi',
              body,
              seoSlug: '',
            },
          ],
        },
        'it',
      ),
    ).toEqual([
      { field: 'title', text: 'Review' },
      { field: 'summary', text: 'Sintesi' },
      { field: 'body', text: body },
    ])
  })
})
