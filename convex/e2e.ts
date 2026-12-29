import { ConvexError, v } from 'convex/values'

import { components } from './_generated/api'
import { internalMutation } from './_generated/server'
import { readDraftSnapshot } from './model/content/drafts'
import { publishSeedContentOnce } from './model/content/seedcontent'
import { documentRefValidator, toDocumentPath } from './model/content/snapshot'
import { readOwnerGithubIds, readTestSignInSecret } from './model/env'
import { seedMetricsOnce } from './model/metrics/seed'
import { recordTestReadings } from './model/metrics/testreadings'
import { admitTestOwner } from './model/owner'
import { isSameSecret } from './model/secret'
import { readTranslationFill, writeTranslationFill } from './model/seed/fill'
import { toTranslationFields } from './model/translations/fields'

/**
 * What only the e2e tests call.
 *
 * Test-only sign-in, so Playwright can drive the CMS without GitHub. Internal,
 * so no client can call it on any deployment: Playwright runs it with the
 * local backend's admin key (`bunx convex run`). As defence in depth it also
 * refuses every call unless `E2E_SIGN_IN_SECRET` is set and the deployment is
 * a local backend (`readTestSignInSecret`). It signs in as the allowlisted
 * GitHub id at `ownerIndex`, through the same allowlist as the GitHub sign-in:
 * each Playwright worker passes its own index, because every sign-in reads
 * all the sessions of its user, so two workers on one user conflict.
 */

const TEST_OWNER_LOGIN = 'e2e-owner'
// Convex Auth's defaults, the same the GitHub sessions get.
const ACCESS_TOKEN_TTL_SECONDS = 60
const SESSION_MAX_LIFETIME_SECONDS = 30 * 24 * 60 * 60

function requireTestSecret(secret: string) {
  const expectedSecret = readTestSignInSecret()
  if (expectedSecret === null || !isSameSecret(secret, expectedSecret)) {
    throw new ConvexError({ kind: 'test-sign-in-disabled' })
  }
}

export const signInAsTestOwner = internalMutation({
  args: { secret: v.string(), ownerIndex: v.number() },
  returns: v.object({ accessToken: v.string(), refreshToken: v.string() }),
  handler: async (ctx, { secret, ownerIndex }) => {
    requireTestSecret(secret)
    const githubIds = readOwnerGithubIds()
    const githubId = githubIds[ownerIndex]
    if (githubId === undefined) {
      throw new Error(
        `OWNER_GITHUB_IDS has ${String(githubIds.length)} ids, so no test owner ${String(ownerIndex)}: add ids or run fewer workers`,
      )
    }
    const userId = await admitTestOwner(
      ctx,
      { githubId, login: TEST_OWNER_LOGIN, name: TEST_OWNER_LOGIN },
      Date.now(),
    )
    // The public sign-in methods of Convex Auth cannot be extended yet, so
    // this issues the session through the core component directly.
    const { accessToken, refreshToken } = await ctx.runMutation(
      components.auth.public._internal_dangerous_signIn,
      {
        userId,
        claims: { method: 'e2e', profile: {} },
        componentPath: 'auth',
        accessTokenTtlSeconds: ACCESS_TOKEN_TTL_SECONDS,
        refreshInactivityTimeoutSeconds: SESSION_MAX_LIFETIME_SECONDS,
        sessionMaxLifetimeSeconds: SESSION_MAX_LIFETIME_SECONDS,
      },
    )
    return { accessToken, refreshToken }
  },
})

/**
 * Starts a test backend: the seed metrics, the mockups' figures for the
 * sources it never reads (no network in the e2e), then the seed content,
 * whose rules refuse a figure no source has. The e2e webServer runs it
 * (`--run e2e:seedTestDeployment`), which passes no argument, so it takes the
 * secret from the environment and refuses without it. Safe to run again.
 */
export const seedTestDeployment = internalMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    if (readTestSignInSecret() === null) {
      throw new ConvexError({ kind: 'test-sign-in-disabled' })
    }
    const now = Date.now()
    await seedMetricsOnce(ctx, now)
    await recordTestReadings(ctx, now)
    await publishSeedContentOnce(ctx, now)
    return null
  },
})

/**
 * Takes one translation of a published document away (`isPresent: false`:
 * every field blank, so the page falls back) or brings the seed's back, and
 * publishes it. The specs that need an untranslated page run it around their
 * test, alone (`playwright.config.ts`). It refuses a document with
 * unpublished changes, which publishing would put out.
 */
export const setTestTranslation = internalMutation({
  args: {
    document: documentRefValidator,
    locale: v.union(v.literal('en'), v.literal('fr'), v.literal('de')),
    isPresent: v.boolean(),
  },
  returns: v.null(),
  handler: async (ctx, { document, locale, isPresent }) => {
    if (readTestSignInSecret() === null) {
      throw new ConvexError({ kind: 'test-sign-in-disabled' })
    }
    const { pending, fills } = await readTranslationFill(ctx, [document])
    const draft = await readDraftSnapshot(ctx, document)
    if (pending.length > 0 || draft === null) {
      throw new Error(`${toDocumentPath(document)} has unpublished changes`)
    }
    const blank = {
      document,
      path: toDocumentPath(document),
      skipped: [],
      writes: toTranslationFields(draft, locale)
        .filter(({ text }) => text !== '')
        .map(({ field }) => ({ field, locale, text: '' })),
    }
    await writeTranslationFill(ctx, isPresent ? fills : [blank], Date.now())
    return null
  },
})
