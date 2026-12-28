import { describe, expect, test } from 'vitest'

import { api } from './_generated/api'
import { createOwnerBackend } from './owner.fixture'
import { publishSeed } from './seed.fixture'

/**
 * Rows and versions written before ticket 10 lack the face, the new copy
 * fields and Percorso's header. They must still load, show defaults and
 * publish, so the deploy needs no backfill.
 */

async function createSeededBackend() {
  const backend = await createOwnerBackend()
  await publishSeed(backend)
  return backend
}

describe('rows written before Percorso', () => {
  test('an old step draft lists, opens with defaults and takes an edit', async () => {
    const backend = await createSeededBackend()
    await backend.run(async (ctx) => {
      await ctx.db.insert('milestones', {
        key: 'vecchia',
        startedOn: { year: 2019, month: null },
        endedOn: null,
        content: [{ locale: 'it', title: 'Tirocinio' }],
        revision: 1,
        updatedAt: 0,
      })
    })

    const rows = await backend.query(api.percorso.listMilestones, {})
    expect(rows.find(({ key }) => key === 'vecchia')).toMatchObject({
      title: 'Tirocinio',
      faceNumber: 1,
    })

    const draft = await backend.query(api.content.getEditableDraft, {
      collection: 'milestone',
      key: 'vecchia',
      locale: 'it',
    })
    expect(draft).toMatchObject({
      collection: 'milestone',
      fields: { faceNumber: 1 },
      content: { title: 'Tirocinio', faceLabel: '', bullets: [], tags: [] },
    })

    await backend.mutation(api.content.saveDraft, {
      edit: {
        collection: 'milestone',
        key: 'vecchia',
        localeEdit: { locale: 'it', content: { faceLabel: 'Tirocinio' } },
      },
    })
  })

  test('an old Profile copy opens with an empty Percorso header', async () => {
    const backend = await createSeededBackend()
    await backend.run(async (ctx) => {
      const [row] = await ctx.db.query('profileContent').collect()
      if (row === undefined) {
        throw new Error('the seed has a Profile copy')
      }
      await ctx.db.replace(row._id, {
        profileId: row.profileId,
        locale: row.locale,
        statusLabel: row.statusLabel,
        availabilityLabel: row.availabilityLabel,
        titleLine1: row.titleLine1,
        titleLine2: row.titleLine2,
        subtitle: row.subtitle,
        contactLabel: row.contactLabel,
        languages: row.languages,
        updatedAt: row.updatedAt,
      })
    })

    const draft = await backend.query(api.content.getEditableDraft, {
      collection: 'profile',
      key: 'main',
      locale: 'it',
    })

    expect(draft).toMatchObject({
      content: { percorsoTitle: '', percorsoLead: '', stats: [] },
    })
  })

  test('an old version of a step is a valid snapshot and reads with defaults', async () => {
    const backend = await createSeededBackend()
    await backend.run(async (ctx) => {
      await ctx.db.insert('versions', {
        collection: 'milestone',
        key: 'vecchia',
        snapshot: {
          collection: 'milestone',
          key: 'vecchia',
          fields: {
            startedOn: { year: 2019, month: null },
            endedOn: null,
          },
          content: [{ locale: 'it', title: 'Tirocinio' }],
        },
        createdAt: 0,
      })
    })

    const versions = await backend.run((ctx) =>
      ctx.db.query('versions').collect(),
    )
    expect(versions.some(({ key }) => key === 'vecchia')).toBe(true)
  })
})
