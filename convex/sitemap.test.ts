import { expect, test } from 'vitest'

import { api } from './_generated/api'
import { createOwnerBackend } from './owner.fixture'

test('before anything is published the sitemap lists the built menu and every language', async () => {
  const backend = await createOwnerBackend()
  expect(await backend.query(api.sitemap.getEntries, {})).toEqual({
    locales: ['it', 'en', 'fr', 'de'],
    sections: ['projects', 'notes', 'careerPath'],
    projects: [],
    notes: [],
    slugs: [],
  })
})

test('a language the owner switched off and a hidden section leave the sitemap', async () => {
  const backend = await createOwnerBackend()
  const { revision } = await backend.mutation(api.content.saveDraft, {
    edit: {
      collection: 'siteSettings',
      key: 'site',
      fields: {
        menu: [
          { section: 'projects', isVisible: true },
          { section: 'notes', isVisible: false },
          { section: 'careerPath', isVisible: true },
        ],
        locales: { en: true, fr: false, de: false },
      },
    },
  })
  await backend.mutation(api.content.publish, {
    selection: [{ collection: 'siteSettings', key: 'site', revision }],
    note: '',
    requestId: crypto.randomUUID(),
  })
  const entries = await backend.query(api.sitemap.getEntries, {})
  expect(entries.locales).toEqual(['it', 'en'])
  expect(entries.sections).toEqual(['projects', 'careerPath'])
})
