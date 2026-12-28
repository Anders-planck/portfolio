import { describe, expect, test } from 'vitest'

import { api } from './_generated/api'
import { createOwnerBackend, type SignedInBackend } from './owner.fixture'
import { publishSeed } from './seed.fixture'

async function createSeededBackend() {
  const backend = await createOwnerBackend()
  await publishSeed(backend)
  return backend
}

async function readPercorso(backend: SignedInBackend) {
  const percorso = await backend.query(api.percorso.getPublished, {
    locales: ['it'],
  })
  if (percorso.status !== 'ready') {
    throw new Error('Expected a published Percorso')
  }
  return percorso
}

function saveMilestone(
  backend: SignedInBackend,
  edit: Record<string, unknown> & { key: string },
) {
  return backend.mutation(api.content.saveDraft, {
    edit: { collection: 'milestone', ...edit },
  })
}

describe('Percorso', () => {
  test('the seeded steps run oldest first, each on its own face, and the stats are metrics', async () => {
    const percorso = await readPercorso(await createSeededBackend())

    expect(
      percorso.milestones.map(({ key, faceNumber }) => [key, faceNumber]),
    ).toEqual([
      ['unife', 3],
      ['a-cube', 2],
      ['madisoft', 1],
      ['progetti-miei', 4],
    ])
    expect(percorso.stats[0]?.value).toEqual([
      {
        kind: 'metric',
        key: 'sdk-downloads',
        text: '8.489',
        verifiedAt: Date.UTC(2026, 10, 23),
      },
    ])
  })

  test('a step edit stays off Percorso until it is published', async () => {
    const backend = await createSeededBackend()
    const { revision } = await saveMilestone(backend, {
      key: 'madisoft',
      localeEdit: { locale: 'it', content: { note: 'Una nota nuova.' } },
    })

    const noteOf = async () =>
      (await readPercorso(backend)).milestones.find(
        ({ key }) => key === 'madisoft',
      )?.note
    expect(await noteOf()).toEqual([
      { kind: 'text', text: 'Responsabile del frontend.' },
    ])
    await backend.mutation(api.content.publish, {
      selection: [{ collection: 'milestone', key: 'madisoft', revision }],
      note: '',
      requestId: crypto.randomUUID(),
    })
    expect(await noteOf()).toEqual([{ kind: 'text', text: 'Una nota nuova.' }])
  })

  test('publish refuses a figure typed into a bullet instead of a metric', async () => {
    const backend = await createSeededBackend()
    const { revision } = await saveMilestone(backend, {
      key: 'madisoft',
      localeEdit: {
        locale: 'it',
        content: { bullets: ['270 PR mergiati'] },
      },
    })

    const outcome = await backend.mutation(api.content.publish, {
      selection: [{ collection: 'milestone', key: 'madisoft', revision }],
      note: '',
      requestId: crypto.randomUUID(),
    })

    expect(outcome.status).toBe('blocked')
  })

  test('saving refuses a step the CMS could not have sent', async () => {
    const backend = await createSeededBackend()

    await expect(
      saveMilestone(backend, {
        key: 'madisoft',
        fields: {
          startedOn: { year: 2026, month: 5 },
          endedOn: { year: 2026, month: 4 },
        },
      }),
    ).rejects.toThrow()
    await expect(
      saveMilestone(backend, { key: 'Not An Anchor' }),
    ).rejects.toThrow()
  })
})

describe('Percorso limits and the CMS', () => {
  test('the career path holds no more steps than its limit', async () => {
    const backend = await createSeededBackend()
    // The seed holds four; six more fill it.
    for (const position of [1, 2, 3, 4, 5, 6]) {
      await saveMilestone(backend, { key: `tappa-${String(position)}` })
    }

    await expect(saveMilestone(backend, { key: 'tappa-7' })).rejects.toThrow()
    expect(await backend.query(api.percorso.listMilestones, {})).toHaveLength(
      10,
    )
  })

  test('the CMS list shows the steps in face order', async () => {
    const backend = await createSeededBackend()

    const rows = await backend.query(api.percorso.listMilestones, {})

    expect(rows.map(({ key }) => key)).toEqual([
      'madisoft',
      'a-cube',
      'unife',
      'progetti-miei',
    ])
  })

  test('saving the Profile refuses more stats than the header holds', async () => {
    const backend = await createSeededBackend()
    const stats = Array.from({ length: 7 }, () => ({
      label: 'Lingue',
      value: 'x',
    }))

    await expect(
      backend.mutation(api.content.saveDraft, {
        edit: {
          collection: 'profile',
          key: 'main',
          localeEdit: { locale: 'it', content: { stats } },
        },
      }),
    ).rejects.toThrow()
  })
})

describe('deleting a step', () => {
  test('a published step stays on Percorso until a publish takes it off, then comes back from the trash as a draft', async () => {
    const backend = await createSeededBackend()
    const keysOf = async () =>
      (await readPercorso(backend)).milestones.map(({ key }) => key)

    expect(
      await backend.mutation(api.percorso.deleteMilestone, {
        key: 'progetti-miei',
      }),
    ).toEqual({ kind: 'deleted' })

    expect(await keysOf()).toContain('progetti-miei')
    const listed = await backend.query(api.percorso.listMilestones, {})
    expect(listed.map(({ key }) => key)).not.toContain('progetti-miei')
    const { documents } = await backend.query(
      api.publishing.getPendingChanges,
      {},
    )
    expect(documents).toMatchObject([
      { collection: 'milestone', key: 'progetti-miei', change: 'removal' },
    ])
    await backend.mutation(api.content.publish, {
      selection: [
        { collection: 'milestone', key: 'progetti-miei', revision: -1 },
      ],
      note: '',
      requestId: crypto.randomUUID(),
    })
    expect(await keysOf()).not.toContain('progetti-miei')

    const [entry] = await backend.query(api.trash.listTrash, {})
    if (entry === undefined) {
      throw new Error('Nothing in the trash')
    }
    await backend.mutation(api.trash.restore, { trashId: entry.trashId })
    const restored = await backend.query(api.percorso.listMilestones, {})
    expect(restored.map(({ key }) => key)).toContain('progetti-miei')
  })
})
