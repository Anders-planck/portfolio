import { Button } from '@astryxdesign/core/Button'
import { HStack } from '@astryxdesign/core/Stack'

import { CmsIcon } from '../../shared/ui/cms/cms-icon'

/** Moves one row of a list up or down, so reordering works by keyboard. */
export function ReorderButtons<Row>({
  items,
  index,
  upLabel,
  downLabel,
  onChange,
}: {
  items: readonly Row[]
  index: number
  upLabel: string
  downLabel: string
  /** The list with the row moved, and where it went. */
  onChange: (items: Row[], to: number) => void
}) {
  const move = (to: number) => {
    const moved = items[index]
    if (moved === undefined) {
      return
    }
    const rest = items.filter((_, at) => at !== index)
    onChange([...rest.slice(0, to), moved, ...rest.slice(to)], to)
  }
  return (
    <HStack gap={0.5}>
      <Button
        isIconOnly
        variant="ghost"
        icon={<CmsIcon name="publish" />}
        label={upLabel}
        isDisabled={index === 0}
        onClick={() => {
          move(index - 1)
        }}
      />
      <Button
        isIconOnly
        variant="ghost"
        icon={
          <HStack className="rotate-180">
            <CmsIcon name="publish" />
          </HStack>
        }
        label={downLabel}
        isDisabled={index === items.length - 1}
        onClick={() => {
          move(index + 1)
        }}
      />
    </HStack>
  )
}
