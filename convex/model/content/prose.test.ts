import { describe, expect, it } from 'vitest'

import { createMilestone } from '../home/home.fixture'
import { EMPTY_PROFILE_CONTENT_FIELDS, EMPTY_PROFILE_FIELDS } from './profile'
import { toProseFieldsFromSnapshot } from './prose'

describe('toProseFieldsFromSnapshot', () => {
  it('lists every copy field of a milestone, bullets and tags one by one', () => {
    const milestone = createMilestone('a-cube', { year: 2023, month: 1 })
    const fields = toProseFieldsFromSnapshot({
      ...milestone,
      content: [
        {
          locale: 'it',
          title: 'Ruolo',
          faceLabel: 'Azienda',
          indexLabel: 'Indice',
          percorsoTitle: 'Titolo',
          note: 'Nota',
          bullets: ['Primo', 'Secondo'],
          tags: ['TypeScript'],
        },
      ],
    })

    expect(fields).toEqual([
      { field: 'title', locale: 'it', text: 'Ruolo' },
      { field: 'faceLabel', locale: 'it', text: 'Azienda' },
      { field: 'indexLabel', locale: 'it', text: 'Indice' },
      { field: 'percorsoTitle', locale: 'it', text: 'Titolo' },
      { field: 'note', locale: 'it', text: 'Nota' },
      { field: 'bullets.0', locale: 'it', text: 'Primo' },
      { field: 'bullets.1', locale: 'it', text: 'Secondo' },
      { field: 'tags.0', locale: 'it', text: 'TypeScript' },
    ])
  })

  it('lists the stats of a Profile so a figure in one must be a metric', () => {
    const fields = toProseFieldsFromSnapshot({
      collection: 'profile',
      key: 'main',
      fields: EMPTY_PROFILE_FIELDS,
      content: [
        {
          locale: 'it',
          ...EMPTY_PROFILE_CONTENT_FIELDS,
          stats: [{ label: 'Download', value: '{{m:sdk-downloads}}' }],
        },
      ],
    })

    expect(fields).toContainEqual({
      field: 'stats.0.label',
      locale: 'it',
      text: 'Download',
    })
    expect(fields).toContainEqual({
      field: 'stats.0.value',
      locale: 'it',
      text: '{{m:sdk-downloads}}',
    })
  })
})
