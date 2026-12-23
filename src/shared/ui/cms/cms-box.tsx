import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { ReactNode } from 'react'

import { CmsIcon } from './cms-icon'
import { CMS_UI_MESSAGES } from './cms-ui-messages'

/** The grey box of the boards: a few things that go together in a form. */
export function CmsBox({ children }: { children: ReactNode }) {
  return (
    <VStack className="bg-muted gap-2.5 rounded-lg p-4" align="start">
      {children}
    </VStack>
  )
}

/** The assistant's box: its name and its rule over what it offers. */
export function CmsAiBox({ children }: { children: ReactNode }) {
  return (
    <CmsBox>
      <HStack align="center" justify="between" gap={2} className="w-full">
        <HStack align="center" gap={2}>
          <CmsIcon name="assistant" size="md" />
          <Text type="body" weight="semibold">
            {CMS_UI_MESSAGES.assistant}
          </Text>
        </HStack>
        <Text type="supporting" size="xsm" color="secondary">
          {CMS_UI_MESSAGES.assistantRule}
        </Text>
      </HStack>
      {children}
    </CmsBox>
  )
}
