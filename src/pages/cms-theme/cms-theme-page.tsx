import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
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
import { ThemeEditor } from '../../features/theme-editor/theme-editor'
import { CmsPageHeader } from '../../shared/cms-page/cms-page-header'
import { CMS_THEME_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { DEFAULT_LOCALE } from '../../shared/i18n/locale'
import { DraftToolbar } from '../../widgets/draft-toolbar/draft-toolbar'

const COPY = CMS_THEME_MESSAGES

/**
 * `/cms/tema` (cms-tema): the theme params, saved as you type and published
 * with the draft toolbar; the colour of each project beneath.
 */
export function CmsThemePage() {
  const draft = useQuery(appearanceDraftQueryOptions())
  const limits = useQuery(appearanceLimitsQueryOptions())
  const isError = draft.isError || limits.isError

  return (
    <VStack gap={5}>
      {draft.isSuccess && limits.isSuccess ? (
        <ThemeWorkspace draft={draft.data} limits={limits.data} />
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

function ThemeWorkspace({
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
  return (
    <VStack gap={5}>
      <CmsPageHeader
        title={COPY.title}
        description={COPY.description}
        actions={
          <HStack gap={2} align="center">
            <Button label={COPY.preview} href="/" target="_blank" />
            <SaveStatus saveState={saveState} onRetry={retry} />
          </HStack>
        }
      />
      <ThemeEditor
        initialTheme={draft.fields.theme}
        limits={limits}
        onChange={(theme) => {
          queueEdit({ fields: { theme } })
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
