import { Button } from '@astryxdesign/core/Button'

import { CmsIcon } from '../../shared/ui/cms/cms-icon'

/** The boards' square ✕ that takes a row out of a list. */
export function RemoveButton({
  label,
  onClick,
}: {
  label: string
  onClick: () => void
}) {
  return (
    <Button
      isIconOnly
      className="size-9 shrink-0"
      icon={<CmsIcon name="close" />}
      label={label}
      onClick={onClick}
    />
  )
}
