import { Banner } from '@astryxdesign/core/Banner'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { useQuery } from '@tanstack/react-query'

import {
  APPEARANCE_DOCUMENT,
  appearanceDraftQueryOptions,
  type EditableAppearanceDraft,
  toDraftEditFromAppearanceEdit,
} from '../../entities/appearance/appearance-draft'
import { SaveStatus } from '../../entities/draft/save-status'
import { useContentDraftAutosave } from '../../entities/draft/use-content-draft-autosave'
import { useHomePreviewLink } from '../../features/home-preview/home-preview-link'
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

  return (
    <VStack gap={5}>
      {draft.isSuccess ? (
        <ThemeWorkspace draft={draft.data} />
      ) : (
        <CmsPageHeader title={COPY.title} description={COPY.description} />
      )}
      {draft.isPending && (
        <Text type="body" role="status">
          {COPY.loading}
        </Text>
      )}
      {draft.isError && <Banner status="error" title={COPY.errorTitle} />}
    </VStack>
  )
}

function ThemeWorkspace({ draft }: { draft: EditableAppearanceDraft }) {
  const { saveState, queueEdit, retry } = useContentDraftAutosave(
    DEFAULT_LOCALE,
    draft.savedAt,
    toDraftEditFromAppearanceEdit,
  )
  const preview = useHomePreviewLink({
    document: APPEARANCE_DOCUMENT,
    locale: DEFAULT_LOCALE,
    isDisabled: saveState.kind !== 'saved',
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
      <ThemeEditor
        initialTheme={draft.fields.theme}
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
