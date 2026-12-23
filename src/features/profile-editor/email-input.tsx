import { TextInput } from '@astryxdesign/core/TextInput'
import { useEffect, useState } from 'react'

import { useEntryError } from '../../entities/draft/entry-errors'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'

const LABEL = CMS_MESSAGES.profile.fields.email
/** What the publish rule takes (`convex/model/content/hrefrule.ts`). */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * The Profile's email, or none. What is no address stays on screen with why,
 * and is never saved: the saved one stays until it is corrected.
 */
export function EmailInput({
  email,
  onChange,
}: {
  email: string
  onChange: (email: string) => void
}) {
  const [state, setState] = useState({ seen: email, text: email })
  // Saved elsewhere: show it.
  if (state.seen !== email) {
    setState({ seen: email, text: email })
  }
  const isRefused = state.text !== '' && !EMAIL.test(state.text)
  const onEntryError = useEntryError(LABEL)
  useEffect(() => {
    onEntryError(isRefused ? 'not-an-email' : null)
  }, [isRefused, onEntryError])

  return (
    <TextInput
      type="email"
      label={LABEL}
      value={state.text}
      {...(isRefused && {
        status: {
          type: 'error' as const,
          message: CMS_MESSAGES.checks.findings['invalid-email'],
        },
      })}
      onChange={(text) => {
        setState({ seen: email, text })
        if (text === '' || EMAIL.test(text)) {
          onChange(text)
        }
      }}
    />
  )
}
