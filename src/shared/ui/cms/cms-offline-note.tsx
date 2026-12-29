import { Text } from '@astryxdesign/core/Text'

import { CMS_UI_MESSAGES } from './cms-ui-messages'

/**
 * Under a button the network is needed for, while there is none: why it is
 * off (Stati, «Senza rete»).
 */
export function CmsOfflineNote({ isOnline }: { isOnline: boolean }) {
  if (isOnline) {
    return null
  }
  return (
    <Text type="supporting" size="sm" color="secondary">
      {CMS_UI_MESSAGES.offlineActions}
    </Text>
  )
}
