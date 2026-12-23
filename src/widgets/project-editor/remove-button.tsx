import { Button } from '@astryxdesign/core/Button'

import { CmsIcon } from '../../shared/ui/cms/cms-icon'
import { useIsPhoneCms } from '../../shared/ui/cms/use-cms-viewport'

/** The boards' square ✕ that takes a row out of a list. */
export function RemoveButton({
  label,
  onClick,
}: {
  label: string
  onClick: () => void
}) {
  // The boards' ✕ grows to a touch target on phones.
  const isPhone = useIsPhoneCms()
  return (
    <Button
      isIconOnly
      className={isPhone ? 'size-11 shrink-0' : 'size-9 shrink-0'}
      icon={<CmsIcon name="close" />}
      label={label}
      onClick={onClick}
    />
  )
}
