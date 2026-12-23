import { HStack } from '@astryxdesign/core/Stack'
import { VisuallyHidden } from '@astryxdesign/core/VisuallyHidden'

import { CmsIcon } from './cms-icon'
import { CMS_UI_MESSAGES } from './cms-ui-messages'

/** The round coloured icon that leads a row about a problem. */
export function CmsToneIcon({ tone }: { tone: 'block' | 'warn' }) {
  return (
    <HStack
      justify="center"
      align="center"
      className={`size-8 shrink-0 rounded-full ${tone === 'block' ? 'bg-error-muted text-on-error-muted' : 'bg-warning-muted text-on-warning-muted'}`}
    >
      <CmsIcon name={tone === 'block' ? 'error' : 'warning'} size="md" />
      <VisuallyHidden>{CMS_UI_MESSAGES.severities[tone]}</VisuallyHidden>
    </HStack>
  )
}
