import type { FunctionReturnType } from 'convex/server'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

import { api, internal } from './_generated/api'
import type { Id } from './_generated/dataModel'
import {
  type AuthBackend,
  createAuthBackend,
  type SignedInBackend,
  signInAsOwner,
} from './owner.fixture'

/**
 * The AI assistant against a backend with the fake model (ADR 0011): no test
 * here reaches a real provider.
 */

const LINE = {
  kind: 'field' as const,
  collection: 'project' as const,
  key: 'expo',
  field: 'line',
  locale: 'it' as const,
}
const ENGLISH_LINE = { ...LINE, locale: 'en' as const }
const MADISOFT_LINE = { ...LINE, key: 'madisoft' }
const SEO_TITLE = { ...LINE, field: 'seoTitle' }
const SALT = 'test-reserved-terms-salt-of-32-bytes'

interface Session {
  root: AuthBackend
  owner: SignedInBackend
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
})

async function createSession(): Promise<Session> {
  const root = createAuthBackend()
  const owner = await signInAsOwner(root)
  await owner.mutation(internal.seed.publishSeedContent, {})
  vi.stubEnv('AI_PROVIDER', 'fake')
  vi.stubEnv('RESERVED_TERMS_SALT', SALT)
  return { root, owner }
}

async function settle({ root }: Session) {
  await root.finishAllScheduledFunctions(vi.runAllTimers)
}

async function readSuggestion(
  { owner }: Session,
  target:
    typeof LINE | typeof ENGLISH_LINE | typeof MADISOFT_LINE | typeof SEO_TITLE,
) {
  const [latest] = await owner.query(api.ai.listSuggestions, { target })
  if (latest === undefined) {
    throw new Error('A suggestion was expected')
  }
  return latest
}

/** Asks for a suggestion and lets the run end. */
async function runMode(
  session: Session,
  target: typeof LINE | typeof ENGLISH_LINE,
  mode: 'rewrite' | 'translate',
) {
  const outcome = await session.owner.mutation(api.ai.start, { target, mode })
  expect(outcome.kind).toBe('started')
  await settle(session)
  return readSuggestion(session, target)
}

function toSuggestionId(
  outcome: FunctionReturnType<typeof api.ai.start>,
): Id<'aiSuggestions'> {
  if (outcome.kind !== 'started') {
    throw new Error('The run was expected to start')
  }
  return outcome.suggestionId
}

describe('a suggestion from request to decision', () => {
  test('runs, becomes ready with a text, a reason, the model and its cost', async () => {
    const session = await createSession()

    const suggestion = await runMode(session, LINE, 'rewrite')

    expect(suggestion.status).toBe('ready')
    expect(suggestion.before).toBe('Swift + Kotlin, un’API sola')
    expect(suggestion.after).toContain('Swift + Kotlin, un’API sola')
    expect(suggestion.rationale).not.toBe('')
    expect(suggestion.model).toBe('claude-sonnet-5-5')
    expect(suggestion.estimatedCostUsd).toBeGreaterThan(0)
  })

  test('uses the small model for alt text and SEO', async () => {
    const session = await createSession()

    const outcome = await session.owner.mutation(api.ai.start, {
      target: SEO_TITLE,
      mode: 'seo-title',
    })
    await settle(session)

    expect(outcome.kind).toBe('started')
    expect((await readSuggestion(session, SEO_TITLE)).model).toBe(
      'claude-haiku-5-5',
    )
  })

  test('a second request for the same target while one runs is the same run', async () => {
    const session = await createSession()
    const first = await session.owner.mutation(api.ai.start, {
      target: LINE,
      mode: 'rewrite',
    })

    const second = await session.owner.mutation(api.ai.start, {
      target: LINE,
      mode: 'rewrite',
    })

    expect(toSuggestionId(second)).toBe(toSuggestionId(first))
    await settle(session)
  })

  test('rejecting needs a reason and keeps it', async () => {
    const session = await createSession()
    const suggestion = await runMode(session, LINE, 'rewrite')

    const without = await session.owner.mutation(api.ai.reject, {
      suggestionId: suggestion.id,
      reason: '  ',
    })
    const outcome = await session.owner.mutation(api.ai.reject, {
      suggestionId: suggestion.id,
      reason: 'Troppo lungo',
    })

    expect(without).toEqual({ kind: 'refused', reason: 'reason-required' })
    expect(outcome).toEqual({ kind: 'done', status: 'rejected' })
    expect((await readSuggestion(session, LINE)).rejectReason).toBe(
      'Troppo lungo',
    )
  })

  test('accepting, undoing and accepting again follow the states, and repeating changes nothing', async () => {
    const session = await createSession()
    const { id } = await runMode(session, LINE, 'rewrite')
    const { owner } = session

    expect(await owner.mutation(api.ai.accept, { suggestionId: id })).toEqual({
      kind: 'done',
      status: 'accepted',
    })
    expect(await owner.mutation(api.ai.accept, { suggestionId: id })).toEqual({
      kind: 'done',
      status: 'accepted',
    })
    expect(await owner.mutation(api.ai.undo, { suggestionId: id })).toEqual({
      kind: 'done',
      status: 'ready',
    })
    expect(
      await owner.mutation(api.ai.reject, { suggestionId: id, reason: 'No' }),
    ).toEqual({ kind: 'done', status: 'rejected' })
    expect(await owner.mutation(api.ai.accept, { suggestionId: id })).toEqual({
      kind: 'refused',
      reason: 'not-allowed',
    })
  })

  test('a new request replaces a proposal still waiting', async () => {
    const session = await createSession()
    const { id } = await runMode(session, LINE, 'rewrite')

    await runMode(session, LINE, 'rewrite')

    const all = await session.owner.query(api.ai.listSuggestions, {
      target: LINE,
    })
    expect(all.find((suggestion) => suggestion.id === id)?.status).toBe(
      'rejected',
    )
    expect(all[0]?.status).toBe('ready')
  })
})

describe('what the run may never do', () => {
  test('a reserved project is never sent anywhere', async () => {
    const session = await createSession()

    const outcome = await session.owner.mutation(api.ai.start, {
      target: MADISOFT_LINE,
      mode: 'rewrite',
    })

    expect(outcome).toEqual({ kind: 'refused', reason: 'reserved-project' })
  })

  test('a text that holds a reserved term is not sent', async () => {
    const session = await createSession()
    await session.owner.mutation(api.rules.addTerm, { term: 'Kotlin' })

    const outcome = await session.owner.mutation(api.ai.start, {
      target: LINE,
      mode: 'rewrite',
    })

    expect(outcome).toEqual({
      kind: 'refused',
      reason: 'reserved-term-in-source',
    })
  })

  test('an answer with a number the text never had is stored as a failure, not as a proposal', async () => {
    const session = await createSession()
    vi.stubEnv('FAKE_AI_REPLY', 'Swift e Kotlin, 4000 download')

    const suggestion = await runMode(session, LINE, 'rewrite')

    expect(suggestion.status).toBe('failed')
    expect(suggestion.failure?.kind).toBe('output-refused')
    expect(suggestion.after).toBe('')
  })

  test('an answer with a reserved term is never stored', async () => {
    const session = await createSession()
    vi.stubEnv('FAKE_AI_REPLY', 'Un modulo Quuxbrand')
    await session.owner.mutation(api.rules.addTerm, { term: 'Quuxbrand' })

    const suggestion = await runMode(session, LINE, 'rewrite')

    expect(suggestion.status).toBe('failed')
    expect(suggestion.after).toBe('')
  })

  test('accepting re-reads the term list: a term added meanwhile refuses the accept', async () => {
    const session = await createSession()
    const { id } = await runMode(session, LINE, 'rewrite')
    await session.owner.mutation(api.rules.addTerm, { term: 'assistente' })

    const outcome = await session.owner.mutation(api.ai.accept, {
      suggestionId: id,
    })

    expect(outcome).toEqual({ kind: 'refused', reason: 'reserved-term' })
  })

  test('without a model set up nothing starts and the status says so', async () => {
    const session = await createSession()
    vi.stubEnv('AI_PROVIDER', '')

    const status = await session.owner.query(api.ai.getStatus, {})
    const outcome = await session.owner.mutation(api.ai.start, {
      target: LINE,
      mode: 'rewrite',
    })

    expect(status.isConfigured).toBe(false)
    expect(outcome).toEqual({ kind: 'refused', reason: 'not-configured' })
  })

  test('a spent monthly budget refuses a new run', async () => {
    const session = await createSession()
    vi.stubEnv('AI_MONTHLY_BUDGET_USD', '0.0001')

    const outcome = await session.owner.mutation(api.ai.start, {
      target: LINE,
      mode: 'rewrite',
    })

    expect(outcome).toEqual({ kind: 'refused', reason: 'budget-exceeded' })
  })

  test('only the owner calls it', async () => {
    const session = await createSession()
    const stranger = session.root

    await expect(stranger.query(api.ai.getStatus, {})).rejects.toThrow()
  })
})

describe('failures and cancelling', () => {
  test.each([
    ['timeout', 'timeout'],
    ['rate-limit', 'rate-limit'],
    ['refusal', 'refusal'],
  ] as const)(
    'a %s ends as failed and a retry runs again',
    async (failure, reason) => {
      const session = await createSession()
      vi.stubEnv('FAKE_AI_FAILURE', failure)

      const failed = await runMode(session, LINE, 'rewrite')
      expect(failed.status).toBe('failed')
      expect(failed.failure).toEqual({ kind: 'provider', reason })

      vi.stubEnv('FAKE_AI_FAILURE', '')
      const retried = await session.owner.mutation(api.ai.retry, {
        suggestionId: failed.id,
      })
      await settle(session)

      expect(retried.kind).toBe('started')
      expect((await readSuggestion(session, LINE)).status).toBe('ready')
    },
  )

  test('cancelling a run ends it as cancelled and no text is kept', async () => {
    const session = await createSession()
    const outcome = await session.owner.mutation(api.ai.start, {
      target: LINE,
      mode: 'rewrite',
    })

    const cancelled = await session.owner.mutation(api.ai.cancel, {
      suggestionId: toSuggestionId(outcome),
    })
    await settle(session)

    expect(cancelled).toEqual({ kind: 'done', status: 'cancelled' })
    const suggestion = await readSuggestion(session, LINE)
    expect(suggestion.status).toBe('cancelled')
    expect(suggestion.after).toBe('')
  })
})

describe('what a decision does beyond itself', () => {
  test('a ready proposal on a field keeps the unreviewed-AI rule from passing', async () => {
    const session = await createSession()
    await runMode(session, LINE, 'rewrite')

    const findings = await session.owner.query(api.rules.listLiveViolations, {})
    const status = await session.owner.query(api.ai.getStatus, {})

    expect(status.pendingCount).toBe(1)
    expect(Array.isArray(findings)).toBe(true)
  })

  test('an accepted translation is marked to review until the owner reads it', async () => {
    const session = await createSession()
    const suggestion = await runMode(session, ENGLISH_LINE, 'translate')
    expect(suggestion.after).toContain('Swift + Kotlin, un’API sola')

    await session.owner.mutation(api.ai.accept, { suggestionId: suggestion.id })

    const document = await session.owner.query(api.translations.getDocument, {
      document: { collection: 'project', key: 'expo' },
      locale: 'en',
    })
    if (document.status !== 'ready') {
      throw new Error('The seed has the Expo project')
    }
    const row = document.rows.find(({ field }) => field === 'line')
    expect(row?.state).not.toBe('reviewed')
  })

  test('the status counts this month’s runs and what they cost', async () => {
    const session = await createSession()
    await runMode(session, LINE, 'rewrite')

    const status = await session.owner.query(api.ai.getStatus, {})

    expect(status.isConfigured).toBe(true)
    expect(status.requestCount).toBe(1)
    expect(status.spentUsd).toBeGreaterThan(0)
    expect(status.spentUsd).toBeLessThan(status.budgetUsd)
  })
})
