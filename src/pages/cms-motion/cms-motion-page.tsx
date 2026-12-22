import { Banner } from '@astryxdesign/core/Banner'
import { HStack, VStack } from '@astryxdesign/core/Stack'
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
import { SaveStatus } from '../../entities/draft/save-status'
import { useContentDraftAutosave } from '../../entities/draft/use-content-draft-autosave'
import { useHomePreviewLink } from '../../features/home-preview/home-preview-link'
import { MotionEditor } from '../../features/motion-editor/motion-editor'
import { CmsPageHeader } from '../../shared/cms-page/cms-page-header'
import { CMS_MOTION_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { DEFAULT_LOCALE } from '../../shared/i18n/locale'
import { DraftToolbar } from '../../widgets/draft-toolbar/draft-toolbar'

const COPY = CMS_MOTION_MESSAGES

/** `/cms/animazioni` (cms-animazioni): the motion params, saved as you type. */
export function CmsMotionPage() {
  const draft = useQuery(appearanceDraftQueryOptions())
  const limits = useQuery(appearanceLimitsQueryOptions())
  const isError = draft.isError || limits.isError

  return (
    <VStack gap={5}>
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
    </VStack>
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
  const preview = useHomePreviewLink({
    document: APPEARANCE_DOCUMENT,
    locale: DEFAULT_LOCALE,
    isDisabled: saveState.kind !== 'saved',
    label: COPY.tryOnSite,
  })
  return (
    <VStack gap={5}>
      <VStack gap={3}>
        <CmsPageHeader
          title={COPY.title}
          description={COPY.description}
          actions={
            <HStack gap={2} align="center">
              {preview.button}
              <SaveStatus saveState={saveState} onRetry={retry} />
            </HStack>
          }
        />
        {/* A row of its own, so the header's actions never move. */}
        {preview.notice === null ? null : (
          <HStack gap={3} align="center" wrap="wrap" className="xl:justify-end">
            {preview.link}
            {preview.notice}
          </HStack>
        )}
      </VStack>
      <MotionEditor
        initialMotion={draft.fields.motion}
        limits={limits}
        onChange={(motion) => {
          queueEdit({ fields: { motion } })
        }}
      />
      <DraftToolbar
        isCompact
        saveState={saveState}
        document={APPEARANCE_DOCUMENT}
        locale={DEFAULT_LOCALE}
        revision={draft.revision}
        onRetry={retry}
      />
    </VStack>
  )
}
