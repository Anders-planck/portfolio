import { Button } from '@astryxdesign/core/Button'
import { useAuthActions } from '@convex-dev/auth/react'
import type { ReactNode } from 'react'

import { useLeave } from '../../entities/draft/leave-guard'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { useIsOnline } from '../../shared/ui/cms/use-is-online'

/**
 * Ends the owner's session; the CMS then shows Accesso again. What is typed
 * is saved first; if it cannot be, «Uscire senza salvare?» asks. Off without
 * the network: the sign-out would clear this browser's tokens and leave the
 * server's session open.
 */
export function SignOutButton({
  size = 'md',
  variant = 'secondary',
  className,
  children,
}: {
  size?: 'sm' | 'md'
  variant?: 'primary' | 'secondary' | 'ghost'
  className?: string
  /** What is drawn in place of the plain label. */
  children?: ReactNode
}) {
  const { signOut } = useAuthActions()
  const isOnline = useIsOnline()
  const leave = useLeave()
  return (
    <Button
      variant={variant}
      size={size}
      // Off, the boards set it at 45% (NotaOffline, TMenuOffline).
      className={`aria-disabled:opacity-45! disabled:opacity-45! ${className ?? ''}`}
      label={CMS_MESSAGES.access.signOut}
      isDisabled={!isOnline}
      // Not clickAction: its transition would hold the question back until
      // the action ends, and the action waits for the answer.
      onClick={() => {
        void (async () => {
          if (await leave()) {
            await signOut()
          }
        })()
      }}
    >
      {children}
    </Button>
  )
}
