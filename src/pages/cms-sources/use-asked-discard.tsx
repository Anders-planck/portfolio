import { useState } from 'react'

import { ConfirmDialog } from '../../shared/ui/confirm-dialog'

/** The question before throwing away what was typed (FontiScarta). */
interface DiscardCopy {
  title: string
  description: string
  keep: string
  confirm: string
}

/**
 * A panel's draft, dropped once saved or given up. «Annulla» (`cancel`)
 * drops it at once when nothing is typed and asks first otherwise:
 * «Continua a scrivere» (or Escape) goes back to the panel as it was, the
 * destructive answer drops it.
 */
export function useAskedDiscard({
  isTyped,
  copy,
  onKeep,
  onClose,
}: {
  isTyped: boolean
  copy: DiscardCopy
  onKeep: ((draft: undefined) => void) | undefined
  onClose: () => void
}) {
  const [isAsking, setIsAsking] = useState(false)
  const discard = () => {
    onKeep?.(undefined)
    onClose()
  }
  const cancel = () => {
    if (isTyped) {
      setIsAsking(true)
      return
    }
    discard()
  }
  const question = isAsking && (
    <ConfirmDialog
      title={copy.title}
      description={copy.description}
      cancelLabel={copy.keep}
      confirmLabel={copy.confirm}
      isDestructive
      onConfirm={() => {
        discard()
        return Promise.resolve()
      }}
      onClose={() => {
        setIsAsking(false)
      }}
    />
  )
  return { discard, cancel, question }
}
