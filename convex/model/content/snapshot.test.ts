import { expect, test } from 'vitest'

import { EMPTY_SITE_SETTINGS_FIELDS } from './sitesettings'
import { type StoredSnapshot, toSnapshotFromStored } from './storedsnapshot'

test('site settings stored before per-language addresses read with none', () => {
  const { menu, isCvButtonVisible, locales, redirects } =
    EMPTY_SITE_SETTINGS_FIELDS
  const oldFields = { menu, isCvButtonVisible, locales, redirects }
  const stored: StoredSnapshot = {
    collection: 'siteSettings',
    key: 'site',
    fields: oldFields,
    content: [],
  }
  expect(toSnapshotFromStored(stored)).toEqual({
    ...stored,
    fields: EMPTY_SITE_SETTINGS_FIELDS,
  })
})
