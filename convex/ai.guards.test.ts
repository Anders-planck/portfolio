import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

import { api, internal } from './_generated/api'
import {
  createSession,
  ENGLISH_LINE,
  LINE,
  runMode,
  saveText,
  settle,
  toSuggestionId,
} from './ai.fixture'
import { toWorstCaseCostUsd } from './model/ai/cost'
import { AI_MODE_SPECS } from './model/ai/modes'
import { stubMediaStorageEnv } from './model/media/storage.fixture'

/**
 * What keeps the assistant honest while things happen at once (ticket 14
 * review): the budget counts runs still going, a decision is refused for a
 * text that moved, and a run that was cancelled and retried has one writer.
 */

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
})

const TITLE = { ...LINE, field: 'title' }
const USAGE = { inputTokens: 10, outputTokens: 10 }

describe('the budget counts runs that are still going', () => {
  test('a second start near the limit is refused until the first run has ended', async () => {
    const session = await createSession()
    const { model, maxOutputTokens } = AI_MODE_SPECS.rewrite
    const worstCase = toWorstCaseCostUsd(model, {
      inputCharacters: 200,
      maxOutputTokens,
    })
    vi.stubEnv('AI_MONTHLY_BUDGET_USD', String(worstCase * 1.5))
    const first = await session.owner.mutation(api.ai.start, {
      target: LINE,
      mode: 'rewrite',
    })

    const second = await session.owner.mutation(api.ai.start, {
      target: TITLE,
      mode: 'rewrite',
    })
    await settle(session)
    const afterward = await session.owner.mutation(api.ai.start, {
      target: TITLE,
      mode: 'rewrite',
    })

    expect(first.kind).toBe('started')
    expect(second).toEqual({ kind: 'refused', reason: 'budget-exceeded' })
    expect(afterward.kind).toBe('started')
  })

  test('a run that ends is charged what it used, not what was set aside', async () => {
    const session = await createSession()
    await runMode(session, LINE, 'rewrite')

    const status = await session.owner.query(api.ai.getStatus, {})

    expect(status.spentUsd).toBeGreaterThan(0)
    expect(status.spentUsd).toBeLessThan(0.01)
    expect(status.requestCount).toBe(1)
  })
})

describe('a decision on a text that moved', () => {
  test('accepting is refused as stale when the text is not the one the proposal replaces', async () => {
    const session = await createSession()
    const { id } = await runMode(session, LINE, 'rewrite')
    await saveText(session, 'it', 'Scritto nel frattempo')

    const outcome = await session.owner.mutation(api.ai.accept, {
      suggestionId: id,
    })

    expect(outcome).toEqual({ kind: 'refused', reason: 'stale' })
  })

  test('undoing is refused as stale when the text is not the accepted one', async () => {
    const session = await createSession()
    const { id, after } = await runMode(session, LINE, 'rewrite')
    await session.owner.mutation(api.ai.accept, { suggestionId: id })
    await saveText(session, 'it', after)
    await saveText(session, 'it', 'Cambiato dopo')

    const outcome = await session.owner.mutation(api.ai.undo, {
      suggestionId: id,
    })

    expect(outcome).toEqual({ kind: 'refused', reason: 'stale' })
  })

  test('undoing works once the accepted text is in the draft', async () => {
    const session = await createSession()
    const { id, after } = await runMode(session, LINE, 'rewrite')
    await session.owner.mutation(api.ai.accept, { suggestionId: id })
    await saveText(session, 'it', after)

    const outcome = await session.owner.mutation(api.ai.undo, {
      suggestionId: id,
    })

    expect(outcome).toEqual({ kind: 'done', status: 'ready' })
  })
})

describe('one writer per run', () => {
  test('what an old attempt reports after a cancel and a retry is ignored', async () => {
    const session = await createSession()
    const { root, owner } = session
    const suggestionId = toSuggestionId(
      await owner.mutation(api.ai.start, { target: LINE, mode: 'rewrite' }),
    )
    await owner.mutation(api.ai.cancel, { suggestionId })
    await owner.mutation(api.ai.retry, { suggestionId })

    const answer = await root.mutation(internal.ai.saveProgress, {
      suggestionId,
      attempt: 1,
      text: 'Dal vecchio tentativo',
      rationale: '',
    })
    await root.mutation(internal.ai.completeRun, {
      suggestionId,
      attempt: 1,
      text: 'Dal vecchio tentativo',
      rationale: '',
      usage: USAGE,
    })
    const [stillRunning] = await owner.query(api.ai.listSuggestions, {
      target: LINE,
    })
    await root.mutation(internal.ai.completeRun, {
      suggestionId,
      attempt: 2,
      text: 'Dal tentativo in corso',
      rationale: 'Ok.',
      usage: USAGE,
    })
    const [done] = await owner.query(api.ai.listSuggestions, { target: LINE })

    expect(answer).toBe('stop')
    expect(stillRunning).toMatchObject({ status: 'running', after: '' })
    expect(done).toMatchObject({
      status: 'ready',
      after: 'Dal tentativo in corso',
    })
  })
})

describe('the status counters', () => {
  test('pending proposals follow ready, accepted, undone and rejected', async () => {
    const session = await createSession()
    const { owner } = session
    const { id, after } = await runMode(session, LINE, 'rewrite')
    const pending = async () =>
      (await owner.query(api.ai.getStatus, {})).pendingCount

    const counts = [await pending()]
    await owner.mutation(api.ai.accept, { suggestionId: id })
    counts.push(await pending())
    await saveText(session, 'it', after)
    await owner.mutation(api.ai.undo, { suggestionId: id })
    counts.push(await pending())
    await owner.mutation(api.ai.reject, { suggestionId: id, reason: 'No' })
    counts.push(await pending())

    expect(counts).toEqual([1, 0, 1, 0])
  })
})

describe('what a translation mark does around an undo', () => {
  test('undoing an accepted translation puts back the mark it replaced', async () => {
    const session = await createSession()
    const { owner } = session
    await saveText(session, 'en', 'Old English line')
    const read = () =>
      owner.query(api.translations.getDocument, {
        document: { collection: 'project', key: 'expo' },
        locale: 'en',
      })
    const first = await read()
    if (first.status !== 'ready') {
      throw new Error('The seed has the Expo project')
    }
    await owner.mutation(api.translations.markReviewed, {
      document: { collection: 'project', key: 'expo' },
      locale: 'en',
      fields: ['line'],
      revision: first.revision,
    })
    const { id, after } = await runMode(session, ENGLISH_LINE, 'translate')
    await owner.mutation(api.ai.accept, { suggestionId: id })
    await saveText(session, 'en', after)
    await owner.mutation(api.ai.undo, { suggestionId: id })
    await saveText(session, 'en', 'Old English line')

    const document = await read()
    if (document.status !== 'ready') {
      throw new Error('The seed has the Expo project')
    }

    expect(document.rows.find(({ field }) => field === 'line')?.state).toBe(
      'reviewed',
    )
  })
})

describe('what is judged while it streams', () => {
  test('a rationale with a reserved term is not stored, not even in part', async () => {
    const session = await createSession()
    const { root, owner } = session
    await owner.mutation(api.rules.addTerm, { term: 'Segretissimo' })
    const suggestionId = toSuggestionId(
      await owner.mutation(api.ai.start, { target: LINE, mode: 'rewrite' }),
    )

    await root.mutation(internal.ai.saveProgress, {
      suggestionId,
      attempt: 1,
      text: 'Testo pulito',
      rationale: 'Ho tolto Segretissimo',
    })

    const [row] = await owner.query(api.ai.listSuggestions, { target: LINE })
    expect(row).toMatchObject({ after: 'Testo pulito', rationale: '' })
  })
})

describe('an answer that was cut', () => {
  test('a run that ran out of room ends as too long, not as unavailable', async () => {
    const session = await createSession()
    vi.stubEnv('FAKE_AI_FAILURE', 'length')

    const failed = await runMode(session, LINE, 'rewrite')

    expect(failed.status).toBe('failed')
    expect(failed.failure).toEqual({ kind: 'provider', reason: 'cut-off' })
  })
})

describe('alt text decisions on an alt that moved', () => {
  async function createAltSession() {
    const session = await createSession()
    stubMediaStorageEnv()
    vi.stubEnv('FAKE_AI_REPLY', 'Una schermata della chat')
    const mediaId = await session.root.run((ctx) =>
      ctx.db.insert('media', {
        objectKey: 'media/0f8b3c52/chat.png',
        fileName: 'chat.png',
        mime: 'image/png',
        bytes: 1000,
        widthPx: 100,
        heightPx: 100,
        uploadRequestId: '0f8b3c52-6f0e-4a7e-9a59-1f9e8d6b2c11',
        uploadedAt: 1,
      }),
    )
    const target = {
      kind: 'media-alt' as const,
      mediaId,
      locale: 'it' as const,
    }
    return { session, target, mediaId }
  }

  test('accepting is refused when the alt was written meanwhile', async () => {
    const { session, target, mediaId } = await createAltSession()
    const { id } = await runMode(session, target, 'alt-text')
    await session.owner.mutation(api.media.saveAlt, {
      mediaId,
      locale: 'it',
      alt: 'Scritta a mano',
    })

    const outcome = await session.owner.mutation(api.ai.accept, {
      suggestionId: id,
    })

    expect(outcome).toEqual({ kind: 'refused', reason: 'stale' })
  })

  test('undoing is refused when the accepted alt was edited meanwhile', async () => {
    const { session, target, mediaId } = await createAltSession()
    const { id } = await runMode(session, target, 'alt-text')
    await session.owner.mutation(api.ai.accept, { suggestionId: id })
    await session.owner.mutation(api.media.saveAlt, {
      mediaId,
      locale: 'it',
      alt: 'Scritta a mano',
    })

    const refused = await session.owner.mutation(api.ai.undo, {
      suggestionId: id,
    })

    expect(refused).toEqual({ kind: 'refused', reason: 'stale' })
  })
})
