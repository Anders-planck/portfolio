import { RefusingTextInput } from '../../entities/draft/refusing-text-input'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'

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
  return (
    <RefusingTextInput
      field="email"
      type="email"
      label={CMS_MESSAGES.profile.fields.email}
      value={email}
      isAccepted={(text) => EMAIL.test(text)}
      refusal={CMS_MESSAGES.checks.findings['invalid-email']}
      onChange={onChange}
    />
  )
}
