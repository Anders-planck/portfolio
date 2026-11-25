import { expect, test } from 'vitest'

import { api, internal } from './_generated/api'
import { createOwnerBackend } from './owner.fixture'

test('the owner picks among the projects in project order, with their colours', async () => {
  const backend = await createOwnerBackend()
  await backend.mutation(internal.seed.publishSeedContent, {})

  const choices = await backend.query(api.projects.listChoices, {})

  expect(choices.slice(0, 2)).toEqual([
    { key: 'madisoft', title: 'Madisoft', colorToken: 'surface' },
    { key: 'sdk', title: 'SDK e-receipts', colorToken: 'blue' },
  ])
  expect(choices).toHaveLength(5)
})
