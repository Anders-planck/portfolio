import { Button } from '@astryxdesign/core/Button'
import { Center } from '@astryxdesign/core/Center'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import {
  CatchBoundary,
  type ErrorComponentProps,
  useRouterState,
} from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CmsIcon } from '../../shared/ui/cms/cms-icon'
import { CmsShellNotice } from '../../shared/ui/cms/cms-shell-notice'
import { useIsPhoneCms } from '../../shared/ui/cms/use-cms-viewport'
import { toErrorCode } from './to-error-code'

const COPY = CMS_MESSAGES.shell

/** The screen in place of one that broke (ErroreCms), inside the shell. */
function CmsErrorScreen({ error }: ErrorComponentProps) {
  const isPhone = useIsPhoneCms()
  return (
    <VStack
      role="alert"
      align="center"
      justify="center"
      className={`flex-1 gap-3.5 text-center ${isPhone ? 'min-h-90 px-2 py-8' : 'min-h-140 px-6 py-12'}`}
    >
      {/* Takes the drafts notice's place, empty: the board shows none. */}
      <CmsShellNotice>{null}</CmsShellNotice>
      <Center className="bg-error-muted text-on-error-muted size-12 rounded-full">
        <CmsIcon name="error" size="lg" />
      </Center>
      <Heading level={1}>{COPY.brokenTitle}</Heading>
      <Text type="body" color="secondary" className="max-w-110 leading-normal">
        {COPY.brokenBody}
      </Text>
      <HStack gap={2} wrap="wrap" justify="center">
        <Button
          variant="primary"
          label={COPY.reload}
          onClick={() => {
            window.location.reload()
          }}
        />
        <Button label={COPY.toOverview} href="/cms" />
      </HStack>
      <Text type="supporting" size="xsm" color="secondary">
        {COPY.errorCode(toErrorCode(error))}
      </Text>
    </VStack>
  )
}

/**
 * Catches what breaks a CMS screen, so the menu stays: going to another
 * screen tries again.
 */
export function CmsErrorBoundary({ children }: { children: ReactNode }) {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  })
  return (
    <CatchBoundary getResetKey={() => pathname} errorComponent={CmsErrorScreen}>
      {children}
    </CatchBoundary>
  )
}
