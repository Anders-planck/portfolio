import { expect, test, vi } from 'vitest'

import type * as review from './model/translations/review'
import { createOwnerBackend } from './owner.fixture'
import { publishSeed } from './seed.fixture'

// A draft that moved on between reading and marking: the only way to it.
vi.mock('./model/translations/review', async (original) => ({
  ...(await original<typeof review>()),
  markTranslationsReviewed: () => Promise.resolve({ kind: 'stale' }),
}))

test('a mark that does not take stops the seed, naming the document and the locale', async () => {
  const backend = await createOwnerBackend()

  await expect(publishSeed(backend)).rejects.toThrow(
    /^\w+\/[\w-]+ (en|fr|de) was not marked reviewed \(stale\)$/,
  )
})
