import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { useQuery } from '@tanstack/react-query'
import { useCallback, useEffect, useId, useState } from 'react'

import { useContentDraftAutosave } from '../../entities/draft/use-content-draft-autosave'
import {
  type EditableMilestoneDraft,
  milestoneDraftQueryOptions,
  type MilestoneEdit,
  toDraftEditFromMilestoneEdit,
} from '../../entities/milestone/milestone-draft'
import type { PercorsoEditorLimits } from '../../entities/percorso/percorso-query-options'
import { MilestoneEditor } from '../../features/milestone-editor/milestone-editor'
import { CMS_PERCORSO_MESSAGES } from '../../shared/i18n/cms-percorso-messages'
import { DEFAULT_LOCALE, type Locale } from '../../shared/i18n/locale'
import { DraftToolbar } from '../../widgets/draft-toolbar/draft-toolbar'

const MILESTONES_COPY = CMS_PERCORSO_MESSAGES.milestones
const EDITOR_COPY = CMS_PERCORSO_MESSAGES.editor

/** One step opened for editing, with its own locale. */
export function MilestoneWorkspace({
  milestoneKey,
  limits,
  onClose,
  onSettledChange,
}: {
  milestoneKey: string
  limits: PercorsoEditorLimits
  onClose: () => void
  onSettledChange: (isSettled: boolean) => void
}) {
  const [locale, setLocale] = useState<Locale>(DEFAULT_LOCALE)
  const draft = useQuery(milestoneDraftQueryOptions(milestoneKey, locale))
  const headingId = useId()

  return (
    <Stack as="section" gap={4} aria-labelledby={headingId}>
      <Heading level={3} id={headingId}>
        {MILESTONES_COPY.editing(
          draft.isSuccess && draft.data.content.title !== ''
            ? draft.data.content.title
            : MILESTONES_COPY.untitled,
        )}
      </Heading>
      {draft.isPending && (
        <Text type="body" role="status">
          {EDITOR_COPY.loading}
        </Text>
      )}
      {draft.isError && (
        <Banner status="error" title={EDITOR_COPY.errorTitle} />
      )}
      {draft.isSuccess && (
        // Keyed by locale: each locale opens with its own saved values.
        <MilestoneDraftWorkspace
          key={locale}
          milestoneKey={milestoneKey}
          draft={draft.data}
          locale={locale}
          limits={limits}
          onLocaleChange={setLocale}
          onSettledChange={onSettledChange}
        />
      )}
      <Button label={MILESTONES_COPY.close} onClick={onClose} />
    </Stack>
  )
}

/** The editor of one step in one locale with its autosave and publish. */
function MilestoneDraftWorkspace({
  milestoneKey,
  draft,
  locale,
  limits,
  onLocaleChange,
  onSettledChange,
}: {
  milestoneKey: string
  draft: EditableMilestoneDraft
  locale: Locale
  limits: PercorsoEditorLimits
  onLocaleChange: (locale: Locale) => void
  onSettledChange: (isSettled: boolean) => void
}) {
  const toDraftEdit = useCallback(
    (edit: MilestoneEdit, editLocale: Locale) =>
      toDraftEditFromMilestoneEdit(milestoneKey, edit, editLocale),
    [milestoneKey],
  )
  const { saveState, queueEdit, retry } = useContentDraftAutosave(
    locale,
    draft.savedAt,
    toDraftEdit,
  )

  // A face swap waits until the open step has no pending or failed save.
  const isSettled = saveState.kind === 'saved'
  useEffect(() => {
    onSettledChange(isSettled)
    return () => {
      onSettledChange(true)
    }
  }, [isSettled, onSettledChange])

  return (
    <VStack gap={6}>
      <DraftToolbar
        document={{ collection: 'milestone', key: milestoneKey }}
        locale={locale}
        revision={draft.revision}
        saveState={saveState}
        onLocaleChange={onLocaleChange}
        onRetry={retry}
      />
      <MilestoneEditor
        initialFields={draft.fields}
        initialContent={draft.content}
        limits={limits}
        onEdit={queueEdit}
      />
    </VStack>
  )
}
