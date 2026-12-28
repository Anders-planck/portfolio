import { describe, expect, test } from 'vitest'

import { api } from './_generated/api'
import { createOwnerBackend, type SignedInBackend } from './owner.fixture'
import { publishSeed } from './seed.fixture'

async function createSeededBackend() {
  const backend = await createOwnerBackend()
  await publishSeed(backend)
  return backend
}

async function readRows(backend: SignedInBackend) {
  return backend.query(api.percorso.listMilestones, {})
}

function pick(
  rows: Awaited<ReturnType<typeof readRows>>,
  key: string,
): { key: string; revision: number; faceNumber: number } {
  const row = rows.find((entry) => entry.key === key)
  if (row === undefined) {
    throw new Error(`No step ${key}`)
  }
  return row
}

/** The findings about steps' faces and names (the seed is Italian only, so
 * translation warnings are also there and not what these tests are about). */
function toMilestoneFindings(
  outcome: object,
  prefix: 'milestone-name' | 'milestone-face' | 'milestone-',
) {
  const findings: { rule: string }[] =
    'findings' in outcome && Array.isArray(outcome.findings)
      ? (outcome.findings as { rule: string }[])
      : []
  return findings.filter(({ rule }) => rule.startsWith(prefix))
}

function publishPair(
  backend: SignedInBackend,
  pair: readonly { key: string; revision: number }[],
) {
  return backend.mutation(api.content.publish, {
    selection: pair.map(({ key, revision }) => ({
      collection: 'milestone' as const,
      key,
      revision,
    })),
    note: '',
    requestId: crypto.randomUUID(),
  })
}

describe('swapping the faces of two steps', () => {
  test('exchanges the real face numbers and moves both revisions', async () => {
    const backend = await createSeededBackend()
    const rows = await readRows(backend)
    const madisoft = pick(rows, 'madisoft')
    const unife = pick(rows, 'unife')

    const outcome = await backend.mutation(api.percorso.swapFaces, {
      first: { key: 'madisoft', revision: madisoft.revision },
      second: { key: 'unife', revision: unife.revision },
    })

    expect(outcome).toEqual({
      kind: 'swapped',
      first: { key: 'madisoft', revision: madisoft.revision + 1 },
      second: { key: 'unife', revision: unife.revision + 1 },
    })
    const after = await readRows(backend)
    expect(pick(after, 'madisoft').faceNumber).toBe(unife.faceNumber)
    expect(pick(after, 'unife').faceNumber).toBe(madisoft.faceNumber)
  })

  test('swaps the values the steps hold, not their places in a list', async () => {
    const backend = await createSeededBackend()
    // The owner picked face 1 by hand for a second step: faces 1,1,3,4.
    const before = await readRows(backend)
    await backend.mutation(api.content.saveDraft, {
      edit: {
        collection: 'milestone',
        key: 'a-cube',
        fields: { faceNumber: 1 },
      },
    })
    const rows = await readRows(backend)
    const progetti = pick(rows, 'progetti-miei')
    const aCube = pick(rows, 'a-cube')

    await backend.mutation(api.percorso.swapFaces, {
      first: { key: 'a-cube', revision: aCube.revision },
      second: { key: 'progetti-miei', revision: progetti.revision },
    })

    const after = await readRows(backend)
    expect(pick(after, 'a-cube').faceNumber).toBe(progetti.faceNumber)
    expect(pick(after, 'progetti-miei').faceNumber).toBe(1)
    expect(before.length).toBe(after.length)
  })

  test('a stale revision on either step changes nothing', async () => {
    const backend = await createSeededBackend()
    const rows = await readRows(backend)
    const madisoft = pick(rows, 'madisoft')
    const unife = pick(rows, 'unife')

    const outcome = await backend.mutation(api.percorso.swapFaces, {
      first: { key: 'madisoft', revision: madisoft.revision },
      second: { key: 'unife', revision: unife.revision - 1 },
    })

    expect(outcome).toEqual({ kind: 'stale' })
    expect(await readRows(backend)).toEqual(rows)
  })

  test('a step that does not exist is reported, nothing changes', async () => {
    const backend = await createSeededBackend()
    const rows = await readRows(backend)
    const madisoft = pick(rows, 'madisoft')

    const outcome = await backend.mutation(api.percorso.swapFaces, {
      first: { key: 'madisoft', revision: madisoft.revision },
      second: { key: 'non-esiste', revision: 1 },
    })

    expect(outcome).toEqual({ kind: 'missing' })
    expect(await readRows(backend)).toEqual(rows)
  })

  test('a step cannot swap with itself', async () => {
    const backend = await createSeededBackend()
    const rows = await readRows(backend)
    const madisoft = pick(rows, 'madisoft')

    await expect(
      backend.mutation(api.percorso.swapFaces, {
        first: { key: 'madisoft', revision: madisoft.revision },
        second: { key: 'madisoft', revision: madisoft.revision },
      }),
    ).rejects.toThrow('cannot swap faces with itself')
    expect(await readRows(backend)).toEqual(rows)
  })
})

describe('publishing swapped steps', () => {
  test('the two drafts publish together, on the swapped faces, with no shared face', async () => {
    const backend = await createSeededBackend()
    const rows = await readRows(backend)
    const outcome = await backend.mutation(api.percorso.swapFaces, {
      first: { key: 'madisoft', revision: pick(rows, 'madisoft').revision },
      second: { key: 'unife', revision: pick(rows, 'unife').revision },
    })
    if (outcome.kind !== 'swapped') {
      throw new Error('Expected the swap to go through')
    }

    const published = await publishPair(backend, [
      outcome.first,
      outcome.second,
    ])

    expect(published.status).toBe('published')
    expect(toMilestoneFindings(published, 'milestone-')).toEqual([])
    const percorso = await backend.query(api.percorso.getPublished, {
      locales: ['it'],
    })
    if (percorso.status !== 'ready') {
      throw new Error('Expected a published Percorso')
    }
    expect(
      percorso.milestones.map(({ key, faceNumber }) => [key, faceNumber]),
    ).toContainEqual(['madisoft', 3])
  })

  test('publishing only one of the two warns of a shared face', async () => {
    const backend = await createSeededBackend()
    const rows = await readRows(backend)
    const outcome = await backend.mutation(api.percorso.swapFaces, {
      first: { key: 'madisoft', revision: pick(rows, 'madisoft').revision },
      second: { key: 'unife', revision: pick(rows, 'unife').revision },
    })
    if (outcome.kind !== 'swapped') {
      throw new Error('Expected the swap to go through')
    }

    const published = await publishPair(backend, [outcome.first])

    expect(published.status).toBe('published')
    expect(toMilestoneFindings(published, 'milestone-')).toMatchObject([
      { rule: 'milestone-face', severity: 'warn' },
    ])
  })
})

describe('publishing a step', () => {
  test('a blank step is refused', async () => {
    const backend = await createSeededBackend()
    const { revision } = await backend.mutation(api.content.saveDraft, {
      edit: {
        collection: 'milestone',
        key: 'vuota',
        fields: { faceNumber: 2 },
      },
    })

    const outcome = await publishPair(backend, [{ key: 'vuota', revision }])

    expect(outcome.status).toBe('blocked')
    expect(toMilestoneFindings(outcome, 'milestone-name')).toMatchObject([
      { rule: 'milestone-name', field: 'title' },
      { rule: 'milestone-name', field: 'faceLabel' },
    ])
  })
})
