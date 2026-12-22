import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { createSession } from './ai.fixture'
import { readSuggestionTarget } from './model/ai/target'
import { readPublishedSnapshotsOf } from './model/content/pointers'

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
})

test('a page’s SEO is written from its published projects, reserved ones aside, before any save', async () => {
  const session = await createSession()

  const { reading, published } = await session.root.run(async (ctx) => ({
    reading: await readSuggestionTarget(
      ctx,
      {
        kind: 'field',
        collection: 'siteSettings',
        key: 'site',
        field: 'seo.projects.description',
        locale: 'it',
      },
      'seo-description',
    ),
    published: await readPublishedSnapshotsOf(ctx, 'project'),
  }))

  const titles = (visibility: 'public' | 'reserved') =>
    published.flatMap((snapshot) =>
      snapshot.collection === 'project' &&
      snapshot.fields.visibility === visibility &&
      !snapshot.fields.isHidden
        ? snapshot.content.flatMap(({ locale, title }) =>
            locale === 'it' && title !== '' ? [title] : [],
          )
        : [],
    )
  expect(titles('public')).not.toEqual([])
  expect(titles('reserved')).not.toEqual([])
  expect(reading).toMatchObject({ kind: 'ready', before: '' })
  const source = reading.kind === 'ready' ? reading.source : ''
  for (const title of titles('public')) {
    expect(source).toContain(title)
  }
  for (const title of titles('reserved')) {
    expect(source).not.toContain(title)
  }
})
