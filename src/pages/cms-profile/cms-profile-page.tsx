import { Banner } from '@astryxdesign/core/Banner'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'

import { useContentDraftAutosave } from '../../entities/draft/use-content-draft-autosave'
import { mediaLibraryQueryOptions } from '../../entities/media/media-library-query-options'
import { percorsoEditorLimitsQueryOptions } from '../../entities/percorso/percorso-query-options'
import {
  type EditableProfileDraft,
  PROFILE_DOCUMENT,
  profileDraftQueryOptions,
  toDraftEditFromProfileEdit,
} from '../../entities/profile/profile-draft'
import type { CvChoices } from '../../features/profile-editor/profile-cv-field'
import { ProfileEditor } from '../../features/profile-editor/profile-editor'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_PERCORSO_MESSAGES } from '../../shared/i18n/cms-percorso-messages'
import { DEFAULT_LOCALE, type Locale } from '../../shared/i18n/locale'
import { DraftToolbar } from '../../widgets/draft-toolbar/draft-toolbar'
import { CmsMilestonesSection } from './cms-milestones-section'
import { ProfileChecks } from './profile-checks'

const PROFILE_COPY = CMS_MESSAGES.profile
const MILESTONES_COPY = CMS_PERCORSO_MESSAGES.milestones

/** `/cms/profilo`: edit the Profile draft, saved as you type, and publish it. */
export function CmsProfilePage() {
  const [locale, setLocale] = useState<Locale>(DEFAULT_LOCALE)
  const draft = useQuery(profileDraftQueryOptions(locale))
  const cvChoices = useCvChoices()
  const limits = useQuery(percorsoEditorLimitsQueryOptions())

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
          cvChoices={cvChoices}
          maxStats={limits.data?.maxStats ?? 0}
          onLocaleChange={setLocale}
        />
      )}
      {limits.isPending && (
        <Text type="body" role="status">
          {MILESTONES_COPY.limitsLoading}
        </Text>
      )}
      {limits.isError && (
        <Banner status="error" title={MILESTONES_COPY.limitsErrorTitle} />
      )}
      {limits.isSuccess && <CmsMilestonesSection limits={limits.data} />}
    </VStack>
  )
}

/** The editor of one locale with its autosave, preview and publish. */
function ProfileDraftWorkspace({
  draft,
  locale,
  cvChoices,
  maxStats,
  onLocaleChange,
}: {
  draft: EditableProfileDraft
  locale: Locale
  cvChoices: CvChoices
  maxStats: number
  onLocaleChange: (locale: Locale) => void
}) {
  const { saveState, queueEdit, retry } = useContentDraftAutosave(
    locale,
    draft.savedAt,
    toDraftEditFromProfileEdit,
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
      <Card padding={5}>
        <VStack gap={3}>
          <Heading level={2}>{PROFILE_COPY.checksSection}</Heading>
          <ProfileChecks />
        </VStack>
      </Card>
      <ProfileEditor
        initialFields={draft.fields}
        initialContent={draft.content}
        cvChoices={cvChoices}
        maxStats={maxStats}
        onEdit={queueEdit}
      />
    </VStack>
  )
}

/** The files in Media the CV can be, with the state of the Media read. */
function useCvChoices(): CvChoices {
  const library = useQuery(mediaLibraryQueryOptions())
  if (library.isError) {
    return { kind: 'failed' }
  }
  if (library.isPending) {
    return { kind: 'loading' }
  }
  return {
    kind: 'ready',
    choices: library.data.media
      .filter((entry) => entry.kind === 'file')
      .map(({ mediaId, fileName }) => ({ mediaId, fileName })),
  }
}
