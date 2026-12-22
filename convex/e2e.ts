import { ConvexError, v } from 'convex/values'

import { components } from './_generated/api'
import { internalMutation } from './_generated/server'
import { readOwnerGithubIds, readTestSignInSecret } from './model/env'
import { findMetricByKey, readLatestReading } from './model/metrics/readings'
import { admitTestOwner } from './model/owner'
import { isSameSecret } from './model/secret'

/**
 * What only the e2e tests call.
 *
 * Test-only sign-in, so Playwright can drive the CMS without GitHub. Internal,
 * so no client can call it on any deployment: Playwright runs it with the
 * local backend's admin key (`bunx convex run`). As defence in depth it also
 * refuses every call unless `E2E_SIGN_IN_SECRET` is set and the deployment is
 * a local backend (`readTestSignInSecret`). It signs in as the first
 * allowlisted GitHub id, through the same allowlist as the GitHub sign-in.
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
  args: { secret: v.string() },
  returns: v.object({ accessToken: v.string(), refreshToken: v.string() }),
  handler: async (ctx, { secret }) => {
    requireTestSecret(secret)
    const [githubId] = readOwnerGithubIds()
    if (githubId === undefined) {
      throw new Error('OWNER_GITHUB_IDS has no id to sign in as')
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

/** Marks the readings a test made, so it can take them back. */
const TEST_EVIDENCE = 'Lettura di prova dei test e2e'

/**
 * The mockups' figures of the automated sources, which a test backend never
 * reads: sdk and expo downloads and commits, as of 23 November 2026.
 */
const TEST_READINGS = [
  { key: 'sdk-downloads', value: 8489, total: null },
  { key: 'expo-mtls-downloads', value: 2150, total: null },
  { key: 'sdk-commits', value: 157, total: 157 },
  { key: 'expo-mtls-commits', value: 31, total: 31 },
]
const TEST_READINGS_AT = Date.UTC(2026, 10, 23)

/** Gives those metrics a reading for a comparison, or takes it back. */
export const setTestReadings = internalMutation({
  args: { secret: v.string(), isRecorded: v.boolean() },
  returns: v.null(),
  handler: async (ctx, { secret, isRecorded }) => {
    requireTestSecret(secret)
    for (const { key, value, total } of TEST_READINGS) {
      const metric = await findMetricByKey(ctx, key)
      if (metric === null) {
        throw new Error(`no metric ${key}: seed the content first`)
      }
      const latest = await readLatestReading(ctx, metric._id)
      if (latest?.evidence === TEST_EVIDENCE) {
        await ctx.db.delete(latest._id)
      }
      if (isRecorded) {
        await ctx.db.insert('metricReadings', {
          metricId: metric._id,
          value,
          total,
          verifiedAt: TEST_READINGS_AT,
          evidence: TEST_EVIDENCE,
          recordedAt: Date.now(),
        })
      }
    }
    return null
  },
})
