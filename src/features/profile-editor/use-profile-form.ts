import { useFollowedDraft } from '../../entities/draft/use-followed-draft'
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
  isSaved = true,
) {
  const [fields, setFields] = useFollowedDraft(initialFields, isSaved)
  const [content, setContent] = useFollowedDraft(initialContent, isSaved)
  return {
    fields,
    content,
    editFields: (edit: Partial<ProfileFields>) => {
      setFields(edit)
      onEdit({ fields: edit })
    },
    editContent: (edit: Partial<ProfileContent>) => {
      setContent(edit)
      onEdit({ content: edit })
    },
  }
}

export type ProfileForm = ReturnType<typeof useProfileForm>
