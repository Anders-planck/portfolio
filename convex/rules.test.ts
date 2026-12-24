import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

import { api, internal } from './_generated/api'
import {
  createOwnerBackend,
  saveWrittenProfile,
  type SignedInBackend,
} from './owner.fixture'
import { keepBlockingFindings } from './publish.fixture'

// Synthetic salt and terms: real reserved terms never appear in the repo.
const SALT = 'a-test-salt-that-is-at-least-thirty-two-bytes'
const TERM = 'Quuxbrand'

beforeEach(() => {
  vi.stubEnv('RESERVED_TERMS_SALT', SALT)
})

afterEach(() => {
  vi.unstubAllEnvs()
})

async function publishSubtitle(backend: SignedInBackend, subtitle: string) {
  const { revision } = await backend.mutation(api.content.saveDraft, {
    edit: {
      collection: 'profile',
      key: 'main',
      localeEdit: { locale: 'en', content: { subtitle } },
    },
  })
  return backend.mutation(api.content.publish, {
    selection: [{ collection: 'profile', key: 'main', revision }],
    note: '',
    requestId: crypto.randomUUID(),
  })
}

/** `rule:severity` of each finding of a publish outcome. */
function listFoundRules(outcome: Awaited<ReturnType<typeof publishSubtitle>>) {
  return 'findings' in outcome
    ? outcome.findings.map(({ rule, severity }) => `${rule}:${severity}`)
    : []
}

async function readReservedTermCount(backend: SignedInBackend) {
  const overview = await backend.query(api.rules.getRulesOverview, {})
  return overview.reservedTermCount
}

describe('reserved terms', () => {
  test('the owner adds a term once; Regole shows a count, never the term', async () => {
    const backend = await createOwnerBackend()

    expect(await backend.mutation(api.rules.addTerm, { term: TERM })).toEqual({
      kind: 'added',
    })
    expect(
      await backend.mutation(api.rules.addTerm, { term: 'QUUX-BRAND' }),
    ).toEqual({ kind: 'already-present' })

    const overview = await backend.query(api.rules.getRulesOverview, {})
    expect(overview.reservedTermCount).toBe(1)
    expect(JSON.stringify(overview).toLowerCase()).not.toContain('quux')
  })

  test('a term blocks a publish in the field and locale that hold it', async () => {
    const backend = await createOwnerBackend()
    await saveWrittenProfile(backend)
    await backend.mutation(api.rules.addTerm, { term: TERM })

    const outcome = await publishSubtitle(backend, 'Built at Qüüxbrand.')

    expect(keepBlockingFindings(outcome)).toEqual({
      status: 'blocked',
      findings: [
        {
          collection: 'profile',
          key: 'main',
          rule: 'reserved-term',
          severity: 'block',
          field: 'subtitle',
          locale: 'en',
          message: 'This field holds a reserved term',
        },
      ],
    })
  })

  test('removing the term by typing it again lets the same text publish', async () => {
    const backend = await createOwnerBackend()
    await saveWrittenProfile(backend)
    await backend.mutation(api.rules.addTerm, { term: TERM })

    expect(
      await backend.mutation(api.rules.removeTerm, { term: 'quuxbrand' }),
    ).toEqual({ kind: 'removed' })
    expect(
      await backend.mutation(api.rules.removeTerm, { term: 'quuxbrand' }),
    ).toEqual({ kind: 'not-found' })
    expect(await readReservedTermCount(backend)).toBe(0)
    expect(await publishSubtitle(backend, 'Built at Quuxbrand.')).toMatchObject(
      { status: 'published' },
    )
  })

  test('a term that cannot be matched is refused and nothing is stored', async () => {
    const backend = await createOwnerBackend()

    expect(await backend.mutation(api.rules.addTerm, { term: ' - ' })).toEqual({
      kind: 'refused',
      reason: 'empty',
    })
    expect(await readReservedTermCount(backend)).toBe(0)
  })

  test('without terms, publish needs no salt', async () => {
    vi.stubEnv('RESERVED_TERMS_SALT', undefined)
    const backend = await createOwnerBackend()
    await saveWrittenProfile(backend)

    expect(await publishSubtitle(backend, 'Built things.')).toMatchObject({
      status: 'published',
    })
  })

  test('the AI assistant learns which fields hold a term, not which term', async () => {
    const backend = await createOwnerBackend()
    await backend.mutation(api.rules.addTerm, { term: TERM })

    expect(
      await backend.query(internal.rules.findReservedTermFields, {
        texts: [
          { field: 'alt', locale: 'it', text: 'Il logo di quuxbrand' },
          { field: 'alt', locale: 'en', text: 'A chart' },
        ],
      }),
    ).toEqual([{ field: 'alt', locale: 'it' }])
  })

  test('live content that holds a term added later is a live violation', async () => {
    const backend = await createOwnerBackend()
    await saveWrittenProfile(backend)
    await publishSubtitle(backend, 'Built at Quuxbrand.')
    expect(await backend.query(api.rules.listLiveViolations, {})).toEqual([])

    await backend.mutation(api.rules.addTerm, { term: TERM })

    expect(await backend.query(api.rules.listLiveViolations, {})).toMatchObject(
      [{ collection: 'profile', key: 'main', rule: 'reserved-term' }],
    )
  })
})

describe('rule settings', () => {
  test('Regole lists every check; only configurable ones carry a setting', async () => {
    const backend = await createOwnerBackend()

    const { checks } = await backend.query(api.rules.getRulesOverview, {})

    expect(checks.map((check) => check.key)).toEqual([
      'metric-numbers',
      'placeholder',
      'reserved-terms',
      'project-ai-section',
      'alt-text',
      'translation-coverage',
      'image-weight',
      'unreviewed-ai',
    ])
    expect(checks[1]).toEqual({
      kind: 'configurable',
      key: 'placeholder',
      isEnabled: true,
      severity: 'block',
    })
    expect(checks[2]).toEqual({ kind: 'always-on', key: 'reserved-terms' })
  })

  test('a check turned off stops blocking; turned back to warn it only warns', async () => {
    const backend = await createOwnerBackend()
    await saveWrittenProfile(backend)
    const placeholderText = 'Built for [client name].'
    expect(await publishSubtitle(backend, placeholderText)).toMatchObject({
      status: 'blocked',
    })

    await backend.mutation(api.rules.chooseRuleSetting, {
      key: 'placeholder',
      isEnabled: true,
      severity: 'warn',
    })
    const warned = await publishSubtitle(backend, placeholderText)
    expect(warned.status).toBe('published')
    expect(listFoundRules(warned)).toContain('placeholder:warn')

    await backend.mutation(api.rules.chooseRuleSetting, {
      key: 'placeholder',
      isEnabled: false,
      severity: 'warn',
    })
    const unchecked = await publishSubtitle(backend, `${placeholderText} [x]`)
    expect(unchecked.status).toBe('published')
    expect(listFoundRules(unchecked)).not.toContain('placeholder:warn')
  })
})

describe('live checks in an editor', () => {
  test('the draft’s findings name the field and locale of a term, not the term', async () => {
    const backend = await createOwnerBackend()
    await backend.mutation(api.rules.addTerm, { term: TERM })
    await backend.mutation(api.content.saveDraft, {
      edit: {
        collection: 'profile',
        key: 'main',
        localeEdit: { locale: 'it', content: { subtitle: 'Da quuxbrand.' } },
      },
    })

    const findings = await backend.query(api.content.getDraftFindings, {
      collection: 'profile',
      key: 'main',
    })

    expect(findings).toContainEqual(
      expect.objectContaining({
        rule: 'reserved-term',
        field: 'subtitle',
        locale: 'it',
      }),
    )
    expect(JSON.stringify(findings).toLowerCase()).not.toContain('quux')
  })

  test('a document never saved has nothing to check', async () => {
    const backend = await createOwnerBackend()

    expect(
      await backend.query(api.content.getDraftFindings, {
        collection: 'profile',
        key: 'main',
      }),
    ).toEqual([])
  })
})
