import { expect, test } from '@playwright/test'

import { publishSeedNote } from './note-seed.fixture'
import { withoutTranslation } from './test-translation.fixture'

// The seed publishes every page in every language, so each test takes away
// the translation it needs and brings it back: the specs run alone and in
// order, first (`playwright.config.ts`).
test.describe.configure({ mode: 'default' })

test.beforeAll(publishSeedNote)

const NOTICE = 'This page is not translated yet: you are reading it in Italian.'

test('an untranslated locale shows the Italian Home with a notice', async ({
  page,
}) => {
  await withoutTranslation(
    { collection: 'page', key: 'home' },
    'en',
    async () => {
      await page.goto('/en')
      await expect(page.getByText(NOTICE)).toBeVisible()
      await expect(
        page.getByRole('heading', { level: 1, name: 'Software Engineer.' }),
      ).toBeVisible()
    },
  )
})

test('an untranslated locale shows the Italian Percorso with a notice', async ({
  page,
}) => {
  await withoutTranslation(
    { collection: 'milestone', key: 'unife' },
    'en',
    async () => {
      await page.goto('/en/percorso')
      await expect(page.getByText(NOTICE)).toBeVisible()
    },
  )
})

test('a note in an untranslated locale falls back to Italian with a notice', async ({
  page,
}) => {
  await withoutTranslation(
    { collection: 'note', key: 'seed-review-agenti' },
    'en',
    async () => {
      await page.goto('/en/note/review-agenti')
      await expect(page.getByText(NOTICE)).toBeVisible()
      await expect(
        page.getByRole('heading', {
          level: 1,
          name: 'Cosa cerco quando rivedo il codice di un agente',
        }),
      ).toBeVisible()
    },
  )
})
