import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { api } from './_generated/api'
import { createSession, runMode, type Session } from './ai.fixture'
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

function saveSettingsSeo(session: Session, title: string) {
  const entry = { title, description: '', ogMediaId: null }
  return session.owner.mutation(api.content.saveDraft, {
    edit: {
      collection: 'siteSettings',
      key: 'site',
      localeEdit: {
        locale: 'it',
        content: {
          labels: { projects: 'Lavori', careerPath: '', notes: '', cv: '' },
          seo: {
            home: entry,
            projects: entry,
            careerPath: entry,
            notes: entry,
            project: entry,
            note: entry,
            notFound: entry,
          },
        },
      },
    },
  })
}

function toSettingsTarget(field: string, locale: 'it' | 'en') {
  return {
    kind: 'field' as const,
    collection: 'siteSettings' as const,
    key: 'site',
    field,
    locale,
  }
}

test.each([
  ['seo.projects.title', 'Titolo scritto'],
  ['seo.project.title', 'Titolo scritto'],
  ['seo.note.title', 'Titolo scritto'],
  ['seo.notFound.title', 'Titolo scritto'],
  ['labels.projects', 'Lavori'],
])('translating %s sends its own Italian text', async (field, italian) => {
  const session = await createSession()
  await saveSettingsSeo(session, 'Titolo scritto')

  const reading = await session.root.run((ctx) =>
    readSuggestionTarget(ctx, toSettingsTarget(field, 'en'), 'translate'),
  )

  expect(reading).toEqual({ kind: 'ready', before: '', source: italian })
})

test('a SEO proposal can be accepted before the settings were ever saved', async () => {
  const session = await createSession()
  // The fake model would otherwise echo the whole page, past the SEO cap.
  vi.stubEnv('FAKE_AI_REPLY', 'I lavori di Anders.')
  const suggestion = await runMode(
    session,
    toSettingsTarget('seo.projects.description', 'it'),
    'seo-description',
  )

  const outcome = await session.owner.mutation(api.ai.accept, {
    suggestionId: suggestion.id,
  })

  expect(outcome).toEqual({ kind: 'done', status: 'accepted' })
})
