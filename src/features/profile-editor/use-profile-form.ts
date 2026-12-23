import { useState } from 'react'

import type {
  ProfileContent,
  ProfileEdit,
  ProfileFields,
} from '../../entities/profile/profile-draft'

/**
 * The values being typed in the Profile of one locale (LEN-05); each change
 * goes to `onEdit`, which saves it. The CMS keys its holder by locale.
 */
export function useProfileForm(
  initialFields: ProfileFields,
  initialContent: ProfileContent,
  onEdit: (edit: ProfileEdit) => void,
) {
  const [fields, setFields] = useState(initialFields)
  const [content, setContent] = useState(initialContent)
  return {
    fields,
    content,
    editFields: (edit: Partial<ProfileFields>) => {
      setFields((current) => ({ ...current, ...edit }))
      onEdit({ fields: edit })
    },
    editContent: (edit: Partial<ProfileContent>) => {
      setContent((current) => ({ ...current, ...edit }))
      onEdit({ content: edit })
    },
  }
}

export type ProfileForm = ReturnType<typeof useProfileForm>
