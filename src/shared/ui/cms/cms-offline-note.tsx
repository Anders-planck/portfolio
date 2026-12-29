import { Text } from '@astryxdesign/core/Text'

import { CMS_UI_MESSAGES } from './cms-ui-messages'

/**
 * Under a button the network is needed for, while there is none: why that
 * button is off, and nothing about the others (NotaPubblicaOffline,
 * AccessiOffline, the menu's foot in NotaOffline).
 */
export function CmsOfflineNote({
  isOnline,
  action,
}: {
  isOnline: boolean
  action: keyof typeof CMS_UI_MESSAGES.offline
}) {
  if (isOnline) {
    return null
  }
  const text = CMS_UI_MESSAGES.offline[action]
  // The menu's foot sets it smaller, under the owner.
  return action === 'signOut' ? (
    <Text
      type="body"
      size="xsm"
      color="secondary"
      as="p"
      className="px-2 pt-0.75 leading-4.25"
    >
      {text}
    </Text>
  ) : (
    <Text
      type="supporting"
      size="sm"
      color="secondary"
      className="leading-normal"
    >
      {text}
    </Text>
  )
}
