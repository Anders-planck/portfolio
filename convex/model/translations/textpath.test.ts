import { describe, expect, test } from 'vitest'

import { withTextAtPath } from './textpath'

describe('withTextAtPath', () => {
  test('changes one text and leaves every other field as it was', () => {
    const current = { title: 'Hello', line: 'A line', tags: ['one'] }
    const source = { title: 'Ciao', line: 'Una riga', tags: ['uno'] }
    expect(withTextAtPath(current, source, ['title'], 'Hi')).toEqual({
      title: 'Hi',
      line: 'A line',
      tags: ['one'],
    })
  })

  test('does not change the record it was given', () => {
    const current = { tags: ['one'] }
    withTextAtPath(current, { tags: ['uno'] }, ['tags', '0'], 'two')
    expect(current).toEqual({ tags: ['one'] })
  })

  test('writes into a list by position', () => {
    const current = { stats: [{ label: 'One', value: '1' }] }
    const source = { stats: [{ label: 'Uno', value: '1' }] }
    expect(
      withTextAtPath(current, source, ['stats', '0', 'label'], 'First'),
    ).toEqual({ stats: [{ label: 'First', value: '1' }] })
  })

  test('a list entry the locale lacks starts blank, with the source shape, and only the written field is filled', () => {
    const source = {
      architecture: [
        { title: 'Uno', detail: 'Dettaglio uno' },
        { title: 'Due', detail: 'Dettaglio due' },
      ],
    }
    const current = { architecture: [{ title: 'One', detail: 'Detail one' }] }
    expect(
      withTextAtPath(current, source, ['architecture', '1', 'title'], 'Two'),
    ).toEqual({
      architecture: [
        { title: 'One', detail: 'Detail one' },
        { title: 'Two', detail: '' },
      ],
    })
  })

  test('a chapter is found by its key, and one the locale lacks is added with its key and address kept', () => {
    const source = {
      chapters: [
        {
          chapterKey: 'hero',
          title: 'Titolo',
          ctas: [{ label: 'Vai', href: '/lavori' }],
        },
        { chapterKey: 'faces', title: 'Facce', ctas: [] },
      ],
    }
    const current = {
      chapters: [{ chapterKey: 'faces', title: 'Faces', ctas: [] }],
    }
    expect(
      withTextAtPath(
        current,
        source,
        ['chapters', 'hero', 'ctas', '0', 'label'],
        'Go',
      ),
    ).toEqual({
      chapters: [
        { chapterKey: 'faces', title: 'Faces', ctas: [] },
        {
          chapterKey: 'hero',
          title: '',
          ctas: [{ label: 'Go', href: '/lavori' }],
        },
      ],
    })
  })

  test('a path the source does not have changes nothing', () => {
    const current = { title: 'Hello' }
    expect(withTextAtPath(current, { title: 'Ciao' }, ['nope'], 'x')).toBeNull()
  })
})
