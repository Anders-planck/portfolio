import { expect, test } from 'vitest'

import { DEFAULT_APPEARANCE } from '../appearance'
import { EMPTY_NOTE_FIELDS } from '../notes/fields'
import { toInitialSnapshot } from './initialsnapshot'
import { EMPTY_PAGE_FIELDS } from './page'
import { EMPTY_PROJECT_FIELDS } from './project'
import { EMPTY_SITE_SETTINGS_FIELDS } from './sitesettings'
import { collectionValidator } from './snapshot'

test('every collection starts from its editor’s empty fields, with no copy', () => {
  const snapshots = collectionValidator.members.map(({ value: collection }) =>
    toInitialSnapshot({ collection, key: 'one' }),
  )

  expect(
    snapshots.map(({ collection, key, content }) => ({
      collection,
      key,
      content,
    })),
  ).toEqual(
    collectionValidator.members.map(({ value: collection }) => ({
      collection,
      key: 'one',
      content: [],
    })),
  )
  expect(
    Object.fromEntries(
      snapshots.map(({ collection, fields }) => [collection, fields]),
    ),
  ).toMatchObject({
    note: EMPTY_NOTE_FIELDS,
    page: EMPTY_PAGE_FIELDS,
    project: EMPTY_PROJECT_FIELDS,
  })
})

test('the appearance and the site settings start from what the site shows unpublished', () => {
  expect(
    toInitialSnapshot({ collection: 'appearance', key: 'site' }).fields,
  ).toEqual(DEFAULT_APPEARANCE)
  expect(
    toInitialSnapshot({ collection: 'siteSettings', key: 'site' }).fields,
  ).toEqual(EMPTY_SITE_SETTINGS_FIELDS)
})
