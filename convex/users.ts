import {
  type GithubProfile,
  vGithubProfile,
} from '@convex-dev/auth/methods/github/server'
import { v } from 'convex/values'

import { internalMutation, internalQuery, query } from './_generated/server'
import { recordActivity } from './model/activity/log'
import { admitOwner, readViewer, requireOwner } from './model/owner'
import type { OwnerProfile } from './model/users'
import { viewerValidator } from './model/users'

/**
 * Users of the CMS (ADR 0005): the GitHub sign-in callbacks of Convex Auth
 * (`auth.ts`) and the viewer the CMS shell reads.
 */

const githubSignInValidator = v.object({
  name: v.literal('github'),
  profile: vGithubProfile,
})

/**
 * Convex Auth's `createUser` for GitHub: refuses accounts off the allowlist.
 * It runs on the first sign-in only (later ones go through `onSignIn`), so it
 * logs that one too.
 */
export const admitGithubUser = internalMutation({
  args: { method: githubSignInValidator },
  returns: v.id('users'),
  handler: async (ctx, { method }) => {
    const now = Date.now()
    const userId = await admitOwner(
      ctx,
      toOwnerProfileFromGithubProfile(method.profile),
      now,
    )
    await recordActivity(ctx, { kind: 'signed-in' }, now)
    return userId
  },
})

/**
 * Convex Auth's `onSignIn` for GitHub: runs on every sign-in, so an account
 * removed from the allowlist gets no new session, and the profile stays fresh.
 */
export const readmitGithubUser = internalMutation({
  args: { method: githubSignInValidator, userId: v.id('users') },
  returns: v.null(),
  handler: async (ctx, { method }) => {
    const now = Date.now()
    await admitOwner(ctx, toOwnerProfileFromGithubProfile(method.profile), now)
    await recordActivity(ctx, { kind: 'signed-in' }, now)
    return null
  },
})

/** `requireOwner` for actions (`requireOwnerInAction`): throws unless owner. */
export const checkOwner = internalQuery({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    await requireOwner(ctx)
    return null
  },
})

/** Who is calling: signed out, signed in but not the owner, or the owner. */
export const getViewer = query({
  args: {},
  returns: viewerValidator,
  handler: (ctx) => readViewer(ctx),
})

function toOwnerProfileFromGithubProfile(profile: GithubProfile): OwnerProfile {
  const { id, login, name, avatarUrl } = profile
  return {
    githubId: id,
    login,
    name: name ?? login,
    ...(avatarUrl === undefined ? {} : { avatarUrl }),
  }
}
