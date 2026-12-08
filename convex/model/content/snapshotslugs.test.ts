import { describe, expect, test } from 'vitest'

import { createProjectSnapshot } from '../projects/projects.fixture'
import { toSiteSettingsSnapshot } from './sitesettings.fixture'
import type { Snapshot } from './snapshot'
import { toLocalizedSlugsOfSnapshot } from './snapshotslugs'
import { type StoredSnapshot, toSnapshotFromStored } from './storedsnapshot'

const STORED_NOTE: StoredSnapshot = {
  collection: 'note',
  key: 'note-a',
  fields: { slug: 'primo', topic: 'ai', linkedProjectKeys: [] },
  content: [
    { locale: 'it', title: 'Titolo', summary: '', body: '' },
    { locale: 'en', title: 'Title', summary: '', body: '', seoSlug: 'first' },
  ],
}

function listSeoSlugs(snapshot: Snapshot): string[] {
  if (snapshot.collection !== 'note' && snapshot.collection !== 'project') {
    throw new Error('Expected a project or a note')
  }
  return snapshot.content.map((record) => record.seoSlug)
}

describe('slugs of a snapshot', () => {
  test('a project holds the slugs of its copies, keyed by the project key', () => {
    const project = createProjectSnapshot('bussola', {
      content: { seoSlug: 'compass' },
      locale: 'en',
    })
    expect(toLocalizedSlugsOfSnapshot(project)).toEqual([
      { kind: 'project', key: 'bussola', locale: 'en', slug: 'compass' },
    ])
    expect(toLocalizedSlugsOfSnapshot(createProjectSnapshot('faro'))).toEqual(
      [],
    )
  })

  test('a note holds its slugs keyed by its own slug, and a copy without one none', () => {
    expect(
      toLocalizedSlugsOfSnapshot(toSnapshotFromStored(STORED_NOTE)),
    ).toEqual([{ kind: 'note', key: 'primo', locale: 'en', slug: 'first' }])
  })

  test('any other document holds none', () => {
    expect(toLocalizedSlugsOfSnapshot(toSiteSettingsSnapshot())).toEqual([])
  })
})

describe('stored snapshots from before per-language slugs', () => {
  test('a note copy without seoSlug is read with an empty one', () => {
    expect(listSeoSlugs(toSnapshotFromStored(STORED_NOTE))).toEqual([
      '',
      'first',
    ])
  })

  test('a project copy without seoSlug is read with an empty one', () => {
    const project = toSnapshotFromStored({
      collection: 'project',
      key: 'bussola',
      fields: {
        order: 1,
        kind: 'personal',
        visibility: 'public',
        colorToken: 'surface',
      },
      content: [{ locale: 'it', title: 'Bussola', line: 'Una riga' }],
    })
    expect(listSeoSlugs(project)).toEqual([''])
  })

  test('site settings that still hold localizedSlugs are read without them', () => {
    const settings = toSnapshotFromStored({
      collection: 'siteSettings',
      key: 'site',
      fields: {
        ...toSiteSettingsSnapshot().fields,
        localizedSlugs: [
          { kind: 'project', key: 'bussola', locale: 'en', slug: 'compass' },
        ],
      },
      content: [],
    })
    expect(settings.fields).not.toHaveProperty('localizedSlugs')
  })
})
