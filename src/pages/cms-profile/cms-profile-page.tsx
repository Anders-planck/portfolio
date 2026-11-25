import { Banner } from '@astryxdesign/core/Banner'
import { Heading } from '@astryxdesign/core/Heading'
import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { useQuery } from '@tanstack/react-query'
import { useCallback, useState } from 'react'

import {
  type EditableProfileDraft,
  PROFILE_DOCUMENT,
  profileDraftQueryOptions,
  type ProfileEdit,
  toDraftEditFromProfileEdit,
} from '../../entities/profile/profile-draft'
import { useDraftAutosave } from '../../features/draft-autosave/use-draft-autosave'
import { ProfileEditor } from '../../features/profile-editor/profile-editor'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { DEFAULT_LOCALE, type Locale } from '../../shared/i18n/locale'
import { DraftToolbar } from '../../widgets/draft-toolbar/draft-toolbar'

const PROFILE_COPY = CMS_MESSAGES.profile

/** `/cms/profilo`: edit the Profile draft, saved as you type, and publish it. */
export function CmsProfilePage() {
  const [locale, setLocale] = useState<Locale>(DEFAULT_LOCALE)
  const draft = useQuery(profileDraftQueryOptions(locale))

  return (
    <VStack gap={6}>
      <VStack gap={2}>
        <Heading level={1}>{PROFILE_COPY.title}</Heading>
        <Text type="body" as="p">
          {PROFILE_COPY.description}
        </Text>
      </VStack>
      {draft.isPending && (
        <Text type="body" role="status">
          {PROFILE_COPY.loading}
        </Text>
      )}
      {draft.isError && (
        <Banner status="error" title={PROFILE_COPY.errorTitle} />
      )}
      {draft.isSuccess && (
        // Keyed by locale: each locale opens with its own saved values.
        <ProfileDraftWorkspace
          key={locale}
          draft={draft.data}
          locale={locale}
          onLocaleChange={setLocale}
        />
      )}
    </VStack>
  )
}

/** The editor of one locale with its autosave, preview and publish. */
function ProfileDraftWorkspace({
  draft,
  locale,
  onLocaleChange,
}: {
  draft: EditableProfileDraft
  locale: Locale
  onLocaleChange: (locale: Locale) => void
}) {
  const toDraftEdit = useCallback(
    (edit: ProfileEdit) => toDraftEditFromProfileEdit(edit, locale),
    [locale],
  )
  const { saveState, queueEdit, retry } = useDraftAutosave(
    toDraftEdit,
    draft.savedAt,
  )

  return (
    <VStack gap={6}>
      <DraftToolbar
        document={PROFILE_DOCUMENT}
        locale={locale}
        revision={draft.revision}
        saveState={saveState}
        onLocaleChange={onLocaleChange}
        onRetry={retry}
      />
      <ProfileEditor
        initialFields={draft.fields}
        initialContent={draft.content}
        onEdit={queueEdit}
      />
    </VStack>
  )
}
