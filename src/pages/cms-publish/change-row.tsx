import { CheckboxInput } from '@astryxdesign/core/CheckboxInput'
import { HStack, VStack } from '@astryxdesign/core/Stack'

import { WholeText } from '../../entities/release/whole-text'
import { CMS_PUBLISHING_MESSAGES } from '../../shared/i18n/cms-publishing-messages'
import { CmsRow } from '../../shared/ui/cms/cms-list'
import { CmsStatus, type CmsTone } from '../../shared/ui/cms/cms-status'

const COPY = CMS_PUBLISHING_MESSAGES.publish.changes

/** One change in Pubblica's list: a box to choose it, its two lines, its status. */
export function ChangeRow({
  id,
  title,
  description,
  status,
  isBlocked,
  isSelected,
  isOpen,
  onOpen,
  onToggle,
}: {
  id: string
  title: string
  description: string
  status: { tone: CmsTone; label: string }
  isBlocked: boolean
  isSelected: boolean
  isOpen: boolean
  onOpen: (id: string) => void
  onToggle: (id: string, isSelected: boolean) => void
}) {
  return (
    <CmsRow
      lead={
        // The board's 22px column for the box.
        <HStack className="w-5.5">
          <CheckboxInput
            label={COPY.select(title)}
            isLabelHidden
            // Under a finger the box is 44px tall: the tick stays in
            // the middle of the row, not at its top.
            className="flex flex-col justify-center"
            value={isSelected && !isBlocked}
            isDisabled={isBlocked}
            onChange={(checked) => {
              onToggle(id, checked)
            }}
          />
        </HStack>
      }
      // The board's rows are 68px: 6px above and below the two lines.
      title={
        <WholeText>
          <VStack className="pt-1.5">{title}</VStack>
        </WholeText>
      }
      description={<VStack className="pb-1.5">{description}</VStack>}
      end={<CmsStatus tone={status.tone} label={status.label} />}
      hasChevron={false}
      isSelected={isOpen}
      onClick={() => {
        onOpen(id)
      }}
    />
  )
}
