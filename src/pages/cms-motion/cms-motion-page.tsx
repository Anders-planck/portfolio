import { Banner } from '@astryxdesign/core/Banner'
import { Text } from '@astryxdesign/core/Text'
import { useQuery } from '@tanstack/react-query'

import {
  APPEARANCE_DOCUMENT,
  appearanceDraftQueryOptions,
  type AppearanceLimits,
  appearanceLimitsQueryOptions,
  type EditableAppearanceDraft,
  toDraftEditFromAppearanceEdit,
} from '../../entities/appearance/appearance-draft'
import { useContentDraftAutosave } from '../../entities/draft/use-content-draft-autosave'
import { PublishOutcomeBanner } from '../../entities/release/publish-outcome-banner'
import { usePublishDraft } from '../../entities/release/use-publish-draft'
import { MotionEditor } from '../../features/motion-editor/motion-editor'
import { CMS_MOTION_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { DEFAULT_LOCALE } from '../../shared/i18n/locale'
import { CmsPageHeader } from '../../shared/ui/cms/cms-page-header'
import { DraftHeader } from '../../widgets/draft-header/draft-header'

const COPY = CMS_MOTION_MESSAGES

/** `/cms/animazioni` (cms-animazioni): the motion params, saved as you type. */
export function CmsMotionPage() {
  const draft = useQuery(appearanceDraftQueryOptions())
  const limits = useQuery(appearanceLimitsQueryOptions())
  const isError = draft.isError || limits.isError

  return (
    <>
      {draft.isSuccess && limits.isSuccess ? (
        <MotionWorkspace draft={draft.data} limits={limits.data} />
      ) : (
        <CmsPageHeader title={COPY.title} description={COPY.description} />
      )}
      {(draft.isPending || limits.isPending) && !isError && (
        <Text type="body" role="status">
          {COPY.loading}
        </Text>
      )}
      {isError && <Banner status="error" title={COPY.errorTitle} />}
    </>
  )
}

function MotionWorkspace({
  draft,
  limits,
}: {
  draft: EditableAppearanceDraft
  limits: AppearanceLimits
}) {
  const { saveState, queueEdit, retry } = useContentDraftAutosave(
    DEFAULT_LOCALE,
    draft.savedAt,
    toDraftEditFromAppearanceEdit,
  )
  const { publishState, publishDraft } = usePublishDraft(APPEARANCE_DOCUMENT)
  return (
    <>
      <DraftHeader
        title={COPY.title}
        description={COPY.description}
        document={APPEARANCE_DOCUMENT}
        revision={draft.revision}
        saveState={saveState}
        onRetry={retry}
        preview={{
          document: APPEARANCE_DOCUMENT,
          locale: DEFAULT_LOCALE,
          label: COPY.tryOnSite,
        }}
      />
      <PublishOutcomeBanner publishState={publishState} />
      <MotionEditor
        isPublishable={saveState.kind === 'saved' && draft.revision !== null}
        onPublish={async () => {
          if (draft.revision !== null) {
            await publishDraft(draft.revision)
          }
        }}
        initialMotion={draft.fields.motion}
        limits={limits}
        onChange={(motion) => {
          queueEdit({ fields: { motion } })
        }}
      />
    </>
  )
}
