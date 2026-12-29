import { Text } from '@astryxdesign/core/Text'
import type { ReactNode } from 'react'

/** Under a button that is off: why, in one short line (NotaPubblicaOffline). */
export function CmsButtonNote({ children }: { children: ReactNode }) {
  return (
    <Text
      type="supporting"
      size="sm"
      color="secondary"
      className="leading-normal"
    >
      {children}
    </Text>
  )
}
