import { Button } from '@astryxdesign/core/Button'
import { useAuthActions } from '@convex-dev/auth/react'
import type { ReactNode } from 'react'

import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'

/** Ends the owner's session; the CMS then shows Accesso again. */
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
  return (
    <Button
      variant={variant}
      size={size}
      {...(className === undefined ? {} : { className })}
      label={CMS_MESSAGES.access.signOut}
      clickAction={async () => {
        await signOut()
      }}
    >
      {children}
    </Button>
  )
}
