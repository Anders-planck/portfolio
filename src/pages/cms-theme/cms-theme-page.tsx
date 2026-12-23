import { Banner } from '@astryxdesign/core/Banner'
import { Text } from '@astryxdesign/core/Text'
import { useQuery } from '@tanstack/react-query'

import {
  APPEARANCE_DOCUMENT,
  appearanceDraftQueryOptions,
  type EditableAppearanceDraft,
  toDraftEditFromAppearanceEdit,
} from '../../entities/appearance/appearance-draft'
import { useContentDraftAutosave } from '../../entities/draft/use-content-draft-autosave'
import { PublishOutcomeBanner } from '../../entities/release/publish-outcome-banner'
import { usePublishDraft } from '../../entities/release/use-publish-draft'
import { ThemeEditor } from '../../features/theme-editor/theme-editor'
import { CMS_THEME_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { DEFAULT_LOCALE } from '../../shared/i18n/locale'
import { CmsPageHeader } from '../../shared/ui/cms/cms-page-header'
import { DraftHeader } from '../../widgets/draft-header/draft-header'

const COPY = CMS_THEME_MESSAGES

/**
 * `/cms/tema` (boards Tema): the theme params, saved as you type and published
 * with the draft toolbar; the colour of each project beneath.
 */
export function CmsThemePage() {
  const draft = useQuery(appearanceDraftQueryOptions())

  return (
    <>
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
    </>
  )
}

function ThemeWorkspace({ draft }: { draft: EditableAppearanceDraft }) {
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
        }}
      />
      <PublishOutcomeBanner publishState={publishState} />
      <ThemeEditor
        isPublishable={saveState.kind === 'saved' && draft.revision !== null}
        onPublish={async () => {
          if (draft.revision !== null) {
            await publishDraft(draft.revision)
          }
        }}
        initialTheme={draft.fields.theme}
        onChange={(theme) => {
          queueEdit({ fields: { theme } })
        }}
      />
    </>
  )
}
