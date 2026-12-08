import { Banner } from '@astryxdesign/core/Banner'
import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'

import { SaveStatus } from '../../entities/draft/save-status'
import { useContentDraftAutosave } from '../../entities/draft/use-content-draft-autosave'
import { mediaLibraryQueryOptions } from '../../entities/media/media-library-query-options'
import {
  type EditableSiteSettingsDraft,
  SITE_SETTINGS_DOCUMENT,
  siteSettingsDraftQueryOptions,
  type SiteSettingsLimits,
  siteSettingsLimitsQueryOptions,
  toDraftEditFromSiteSettingsEdit,
} from '../../entities/site-settings/site-settings-draft'
import type { ImageChoices } from '../../features/site-settings-editor/seo-editor'
import { SiteSettingsEditor } from '../../features/site-settings-editor/site-settings-editor'
import { CmsPageHeader } from '../../shared/cms-page/cms-page-header'
import { CMS_SITE_SETTINGS_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { DEFAULT_LOCALE, type Locale } from '../../shared/i18n/locale'
import { DraftToolbar } from '../../widgets/draft-toolbar/draft-toolbar'

const COPY = CMS_SITE_SETTINGS_MESSAGES

/** The images of Media an Open Graph image can be. */
function useImageChoices(): ImageChoices {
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
      .filter((entry) => entry.kind === 'image')
      .map(({ mediaId, fileName }) => ({ mediaId, fileName })),
  }
}

/**
 * `/cms/navigazione` (cms-navigazione): menu, languages, SEO per page and
 * language, and redirects, saved as you type and published as one document.
 */
export function CmsNavigationPage() {
  const [locale, setLocale] = useState<Locale>(DEFAULT_LOCALE)
  const draft = useQuery(siteSettingsDraftQueryOptions(locale))
  const limits = useQuery(siteSettingsLimitsQueryOptions())
  const imageChoices = useImageChoices()
  const isError = draft.isError || limits.isError

  return (
    <VStack gap={5}>
      {draft.isSuccess && limits.isSuccess ? (
        // Keyed by locale: each locale opens with its own saved SEO texts.
        <SiteSettingsWorkspace
          key={locale}
          draft={draft.data}
          limits={limits.data}
          imageChoices={imageChoices}
          locale={locale}
          onLocaleChange={setLocale}
        />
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

function SiteSettingsWorkspace({
  draft,
  limits,
  imageChoices,
  locale,
  onLocaleChange,
}: {
  draft: EditableSiteSettingsDraft
  limits: SiteSettingsLimits
  imageChoices: ImageChoices
  locale: Locale
  onLocaleChange: (locale: Locale) => void
}) {
  const { saveState, queueEdit, retry } = useContentDraftAutosave(
    locale,
    draft.savedAt,
    toDraftEditFromSiteSettingsEdit,
  )
  return (
    <VStack gap={5}>
      <CmsPageHeader
        title={COPY.title}
        description={COPY.description}
        actions={<SaveStatus saveState={saveState} onRetry={retry} />}
      />
      <SiteSettingsEditor
        initialFields={draft.fields}
        initialContent={draft.content}
        limits={limits}
        imageChoices={imageChoices}
        onEdit={queueEdit}
      />
      <DraftToolbar
        isCompact
        saveState={saveState}
        document={SITE_SETTINGS_DOCUMENT}
        locale={locale}
        revision={draft.revision}
        onLocaleChange={onLocaleChange}
        onRetry={retry}
      />
    </VStack>
  )
}
