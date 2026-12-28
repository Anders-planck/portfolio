import { expect, test } from 'vitest'

import { api } from './_generated/api'
import { createOwnerBackend, type SignedInBackend } from './owner.fixture'
import { publishSeed } from './seed.fixture'

async function saveAndPublish(
  backend: SignedInBackend,
  edit: { key: string; fields?: { isHidden: boolean }; seoSlug?: string },
) {
  const { revision } = await backend.mutation(api.content.saveDraft, {
    edit: {
      collection: 'project',
      key: edit.key,
      ...(edit.fields === undefined ? {} : { fields: edit.fields }),
      ...(edit.seoSlug === undefined
        ? {}
        : {
            localeEdit: {
              locale: 'en',
              content: {
                title: 'Compass',
                aiProduct: 'AI in the product.',
                aiDev: 'AI to build it.',
                seoSlug: edit.seoSlug,
              },
            },
          }),
    },
  })
  return backend.mutation(api.content.publish, {
    selection: [{ collection: 'project', key: edit.key, revision }],
    note: '',
    requestId: crypto.randomUUID(),
  })
}

/** The rules that block an outcome, or nothing when it published. */
function listBlockingRules(
  outcome: Awaited<ReturnType<typeof saveAndPublish>>,
) {
  return 'findings' in outcome
    ? outcome.findings
        .filter(({ severity }) => severity === 'block')
        .map(({ rule }) => rule)
    : []
}

async function createSeededBackend() {
  const backend = await createOwnerBackend()
  await publishSeed(backend)
  return backend
}

test('the address of a hidden project stays reserved', async () => {
  const backend = await createSeededBackend()
  expect(
    await saveAndPublish(backend, {
      key: 'comanda',
      fields: { isHidden: true },
    }),
  ).toMatchObject({ status: 'published' })

  const outcome = await saveAndPublish(backend, {
    key: 'bussola',
    seoSlug: 'comanda',
  })

  expect(outcome.status).toBe('blocked')
  expect(listBlockingRules(outcome)).toContain('slug-taken')
})

test('a hidden project shown again finds its addresses still free', async () => {
  const backend = await createSeededBackend()
  await saveAndPublish(backend, {
    key: 'comanda',
    fields: { isHidden: true },
    seoSlug: 'order',
  })
  for (const [seoSlug, rule] of [
    ['comanda', 'slug-taken'],
    ['order', 'slug-duplicate'],
  ] as const) {
    expect(
      listBlockingRules(
        await saveAndPublish(backend, { key: 'bussola', seoSlug }),
      ),
    ).toEqual([rule])
  }

  expect(
    await saveAndPublish(backend, {
      key: 'comanda',
      fields: { isHidden: false },
    }),
  ).toMatchObject({ status: 'published' })
})
