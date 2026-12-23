import { Center } from '@astryxdesign/core/Center'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import { CMS_MOTION_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { CmsIcon } from '../../shared/ui/cms/cms-icon'
import { CmsList } from '../../shared/ui/cms/cms-list'

const COPY = CMS_MOTION_MESSAGES

/** The rules that always apply: text, not switches (resolution 18). */
export function AccessibilityPanel() {
  return (
    <CmsList label={COPY.accessibilitySection}>
      {COPY.accessibilityRules.map(({ title, note }) => (
        <HStack
          as="li"
          key={title}
          align="center"
          className="bg-surface min-h-14.5 gap-3.5 px-3.5 py-2.25"
        >
          <Center
            aria-hidden
            className="bg-success-muted text-on-success-muted size-8 rounded-full"
          >
            <CmsIcon name="success" size="md" />
          </Center>
          <VStack>
            <Text weight="semibold">{title}</Text>
            <Text type="supporting" color="secondary">
              {note}
            </Text>
          </VStack>
        </HStack>
      ))}
    </CmsList>
  )
}
