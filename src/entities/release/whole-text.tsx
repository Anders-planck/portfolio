import { VStack } from '@astryxdesign/core/Stack'
import type { ReactNode } from 'react'

import { useIsNarrowCms } from '../../shared/ui/cms/use-cms-viewport'

/**
 * A line of a row that wraps at any width: `CmsRow` cuts it to one above
 * 1100px, and what is cut can only be read with a mouse.
 */
export function WholeText({ children }: { children: ReactNode }) {
  // Narrower, the row already wraps.
  return useIsNarrowCms() ? (
    children
  ) : (
    <VStack className="break-normal whitespace-normal">{children}</VStack>
  )
}
