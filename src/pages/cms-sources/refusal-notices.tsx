import { VStack } from '@astryxdesign/core/Stack'

import { CmsNotice } from '../../shared/ui/cms/cms-notice'

/** Why a panel's write was refused, one message a reason. */
export function RefusalNotices({ reasons }: { reasons: string[] }) {
  return reasons.map((reason) => (
    // Its own box: alone, a notice shrinks in the sheet under its words.
    <VStack key={reason}>
      <CmsNotice tone="err" lead={reason} />
    </VStack>
  ))
}
