import type { FunctionArgs, FunctionReturnType } from 'convex/server'
import { expect, vi } from 'vitest'

import { api } from './_generated/api'
import type { Id } from './_generated/dataModel'
import {
  type AuthBackend,
  createAuthBackend,
  type SignedInBackend,
  signInAsOwner,
} from './owner.fixture'
import { publishSeed } from './seed.fixture'

/** Shared set-up of the AI assistant tests: a signed-in owner and the fake model (ADR 0011). */

export const LINE = {
  kind: 'field' as const,
  collection: 'project' as const,
  key: 'expo',
  field: 'line',
  locale: 'it' as const,
}
export const ENGLISH_LINE = { ...LINE, locale: 'en' as const }
export const MADISOFT_LINE = { ...LINE, key: 'madisoft' }
export const SEO_TITLE = { ...LINE, field: 'seoTitle' }
const SALT = 'test-reserved-terms-salt-of-32-bytes'

export interface Session {
  root: AuthBackend
  owner: SignedInBackend
}

export async function createSession(): Promise<Session> {
  const root = createAuthBackend()
  const owner = await signInAsOwner(root)
  await publishSeed(owner)
  vi.stubEnv('AI_PROVIDER', 'fake')
  vi.stubEnv('RESERVED_TERMS_SALT', SALT)
  return { root, owner }
}

export async function settle({ root }: Session) {
  await root.finishAllScheduledFunctions(vi.runAllTimers)
}

export async function readSuggestion(
  { owner }: Session,
  target: FunctionArgs<typeof api.ai.listSuggestions>['target'],
) {
  const [latest] = await owner.query(api.ai.listSuggestions, { target })
  if (latest === undefined) {
    throw new Error('A suggestion was expected')
  }
  return latest
}

/** Asks for a suggestion and lets the run end. */
export async function runMode(
  session: Session,
  target: FunctionArgs<typeof api.ai.start>['target'],
  mode: FunctionArgs<typeof api.ai.start>['mode'],
) {
  const outcome = await session.owner.mutation(api.ai.start, { target, mode })
  expect(outcome.kind).toBe('started')
  await settle(session)
  return readSuggestion(session, target)
}

export function toSuggestionId(
  outcome: FunctionReturnType<typeof api.ai.start>,
): Id<'aiSuggestions'> {
  if (outcome.kind !== 'started') {
    throw new Error('The run was expected to start')
  }
  return outcome.suggestionId
}

/** What the editor does when the owner types or an accepted text is applied. */
export function saveText(
  { owner }: Session,
  locale: 'it' | 'en',
  line: string,
) {
  return owner.mutation(api.content.saveDraft, {
    edit: {
      collection: 'project',
      key: 'expo',
      localeEdit: { locale, content: { line } },
    },
  })
}
