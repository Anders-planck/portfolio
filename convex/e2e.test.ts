import { ConvexError } from 'convex/values'
import { afterEach, describe, expect, test, vi } from 'vitest'

import { internal } from './_generated/api'
import { signInAsTestOwner as signInAsTestOwnerFunction } from './e2e'
import {
  createAuthBackend,
  stubLocalOwnerEnv,
  TEST_OWNER_GITHUB_ID,
  TEST_SIGN_IN_SECRET,
} from './owner.fixture'

afterEach(() => {
  vi.unstubAllEnvs()
})

const SECOND_TEST_OWNER_GITHUB_ID = '1000002'

/** A local backend that allowlists two test owners, as the e2e workers get. */
function stubTwoTestOwnersEnv() {
  stubLocalOwnerEnv()
  vi.stubEnv(
    'OWNER_GITHUB_IDS',
    `${TEST_OWNER_GITHUB_ID},${SECOND_TEST_OWNER_GITHUB_ID}`,
  )
}

function signInAsTestOwner(secret: string = TEST_SIGN_IN_SECRET) {
  return createAuthBackend().mutation(internal.e2e.signInAsTestOwner, {
    secret,
    ownerIndex: 0,
  })
}

describe('test-only sign-in', () => {
  test('a local backend with the secret set issues an owner session', async () => {
    stubLocalOwnerEnv()

    const tokens = await signInAsTestOwner()

    expect(tokens.accessToken).not.toBe('')
    expect(tokens.refreshToken).not.toBe('')
  })

  test('a cloud deployment refuses it even with the secret set', async () => {
    stubLocalOwnerEnv()
    vi.stubEnv('CONVEX_CLOUD_URL', 'https://happy-otter-123.convex.cloud')

    await expect(signInAsTestOwner()).rejects.toThrow(ConvexError)
  })

  test('it is off when the secret is not set', async () => {
    stubLocalOwnerEnv()
    vi.stubEnv('E2E_SIGN_IN_SECRET', '')

    await expect(signInAsTestOwner()).rejects.toThrow(ConvexError)
  })

  test('a wrong secret is refused', async () => {
    stubLocalOwnerEnv()

    await expect(
      signInAsTestOwner(`wrong-${TEST_SIGN_IN_SECRET}`),
    ).rejects.toThrow(ConvexError)
  })

  test('each index signs in as its own owner, so parallel workers share no sessions', async () => {
    stubTwoTestOwnersEnv()
    const backend = createAuthBackend()

    for (const ownerIndex of [0, 1, 1]) {
      await backend.mutation(internal.e2e.signInAsTestOwner, {
        secret: TEST_SIGN_IN_SECRET,
        ownerIndex,
      })
    }

    const users = await backend.run((ctx) => ctx.db.query('users').collect())
    expect(users.map((user) => user.githubId).sort()).toEqual([
      TEST_OWNER_GITHUB_ID,
      SECOND_TEST_OWNER_GITHUB_ID,
    ])
  })

  test('an index past the allowlist fails and says so', async () => {
    stubTwoTestOwnersEnv()

    await expect(
      createAuthBackend().mutation(internal.e2e.signInAsTestOwner, {
        secret: TEST_SIGN_IN_SECRET,
        ownerIndex: 2,
      }),
    ).rejects.toThrow('OWNER_GITHUB_IDS has 2 ids, so no test owner 2')
  })

  test('no client can call it: it is an internal function', () => {
    expect(signInAsTestOwnerFunction.isInternal).toBe(true)
  })

  test('an existing owner keeps their GitHub login and name', async () => {
    stubLocalOwnerEnv()
    const backend = createAuthBackend()
    const userId = await backend.mutation(internal.users.admitGithubUser, {
      method: {
        name: 'github',
        profile: {
          id: TEST_OWNER_GITHUB_ID,
          login: 'Anders-planck',
          name: 'Anders Planck',
          emailVerified: true,
        },
      },
    })

    await backend.mutation(internal.e2e.signInAsTestOwner, {
      secret: TEST_SIGN_IN_SECRET,
      ownerIndex: 0,
    })

    expect(await backend.run((ctx) => ctx.db.get(userId))).toMatchObject({
      login: 'Anders-planck',
      name: 'Anders Planck',
    })
  })
})
