import { Banner } from '@astryxdesign/core/Banner'
import { Heading } from '@astryxdesign/core/Heading'
import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'

import { useContentDraftAutosave } from '../../entities/draft/use-content-draft-autosave'
import { homeEditorLimitsQueryOptions } from '../../entities/home/home-query-options'
import {
  type EditablePageDraft,
  HOME_PAGE_DOCUMENT,
  homePageDraftQueryOptions,
  toDraftEditFromPageEdit,
} from '../../entities/page/page-draft'
import type { ChapterLimits } from '../../features/page-editor/chapter-editor'
import { PageEditor } from '../../features/page-editor/page-editor'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { DEFAULT_LOCALE, type Locale } from '../../shared/i18n/locale'
import { DraftToolbar } from '../../widgets/draft-toolbar/draft-toolbar'

const PAGES_COPY = CMS_MESSAGES.pages

/**
 * `/cms/pagine` (cms-pagine): Home's chapters, saved as you type, with a
 * preview of the draft on Home and publish.
 */
export function CmsPagesPage() {
  const [locale, setLocale] = useState<Locale>(DEFAULT_LOCALE)
  const draft = useQuery(homePageDraftQueryOptions(locale))
  const limits = useQuery(homeEditorLimitsQueryOptions())
  const isError = draft.isError || limits.isError

  return (
    <VStack gap={6}>
      <VStack gap={2}>
        <Heading level={1}>{PAGES_COPY.title}</Heading>
        <Text type="body" as="p">
          {PAGES_COPY.description}
        </Text>
      </VStack>
      {(draft.isPending || limits.isPending) && !isError && (
        <Text type="body" role="status">
          {PAGES_COPY.loading}
        </Text>
      )}
      {isError && <Banner status="error" title={PAGES_COPY.errorTitle} />}
      {draft.isSuccess && limits.isSuccess && (
        // Keyed by locale: each locale opens with its own saved values.
        <PageDraftWorkspace
          key={locale}
          draft={draft.data}
          limits={{
            scrollShare: limits.data.scrollShare,
            slabCount: limits.data.slabCount,
          }}
          locale={locale}
          onLocaleChange={setLocale}
        />
      )}
    </VStack>
  )
}

function PageDraftWorkspace({
  draft,
  limits,
  locale,
  onLocaleChange,
}: {
  draft: EditablePageDraft
  limits: ChapterLimits
  locale: Locale
  onLocaleChange: (locale: Locale) => void
}) {
  const { saveState, queueEdit, retry } = useContentDraftAutosave(
    locale,
    draft.savedAt,
    toDraftEditFromPageEdit,
  )

  return (
    <VStack gap={6}>
      <DraftToolbar
        document={HOME_PAGE_DOCUMENT}
        locale={locale}
        revision={draft.revision}
        saveState={saveState}
        onLocaleChange={onLocaleChange}
        onRetry={retry}
      />
      <PageEditor
        initialFields={draft.fields}
        initialContent={draft.content}
        limits={limits}
        onEdit={queueEdit}
      />
    </VStack>
  )
}
