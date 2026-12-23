import { Heading } from '@astryxdesign/core/Heading'
import { Link } from '@astryxdesign/core/Link'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { useOauth } from '@convex-dev/auth/methods/github/react'

import { SignInWithGithubButton } from '../../features/owner-auth/sign-in-with-github-button'
import { SignOutButton } from '../../features/owner-auth/sign-out-button'
import {
  type AccessProblem,
  toAccessProblemFromFlowError,
} from '../../features/owner-auth/to-access-problem-from-flow-error'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'

const COPY = CMS_MESSAGES.access

/** A wrong account is the screen's own title, not a message on it. */
const PROBLEM_TITLES: Record<Exclude<AccessProblem, 'not-owner'>, string> = {
  cancelled: COPY.cancelledTitle,
  expired: COPY.expiredTitle,
  failed: COPY.failedTitle,
}

/**
 * Accesso: the only CMS screen before sign-in (resolution 20: "Accedi con
 * GitHub", no repo or branch wording). It says nothing of the content.
 * `isSignedInAsOther` is a session whose account is no longer on the
 * allowlist: it can only sign out.
 */
export function CmsAccessScreen({
  isSignedInAsOther,
}: {
  isSignedInAsOther: boolean
}) {
  const { flowError } = useOauth()
  const problem = isSignedInAsOther
    ? 'not-owner'
    : toAccessProblemFromFlowError(flowError)
  const isNotOwner = problem === 'not-owner'
  return (
    <VStack
      as="main"
      align="center"
      justify="center"
      className="bg-body min-h-dvh p-5"
    >
      <VStack
        align="start"
        className="bg-surface w-full max-w-110 gap-5 rounded-3xl md:rounded-xl px-7 py-8 shadow-md"
      >
        <HStack
          align="center"
          justify="center"
          aria-hidden="true"
          className="bg-accent-bg size-12 shrink-0 rounded-full"
        >
          <Text type="body" size="lg" weight="bold" className="text-on-accent">
            {COPY.mark}
          </Text>
        </HStack>
        <VStack>
          <Heading level={1}>
            {isNotOwner ? COPY.notOwnerTitle : COPY.title}
          </Heading>
          <Text
            type="body"
            color="secondary"
            as="p"
            // 15px, between the two text sizes of the scale, as the board has it.
            className="mt-1 text-[length:calc((var(--font-size-base)+var(--font-size-lg))/2)] leading-normal"
          >
            {isNotOwner ? COPY.notOwnerDescription : COPY.description}
          </Text>
        </VStack>
        {problem !== null && problem !== 'not-owner' && (
          <VStack className="w-full">
            <CmsNotice tone="err">{PROBLEM_TITLES[problem]}</CmsNotice>
          </VStack>
        )}
        <VStack className="w-full">
          {isSignedInAsOther ? (
            <SignOutButton variant="primary" className="h-13 w-full">
              <Text type="label" size="lg" weight="semibold" color="inherit">
                {COPY.signOut}
              </Text>
            </SignOutButton>
          ) : (
            <SignInWithGithubButton />
          )}
        </VStack>
        {!isSignedInAsOther && (
          <Link
            href="/"
            hasUnderline
            weight="semibold"
            color="inherit"
            // A 44px target that takes no more room than the line of text.
            className="text-accent-bg -my-3.5 py-3.5"
          >
            {COPY.backToSite}
          </Link>
        )}
      </VStack>
    </VStack>
  )
}
