import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'

import { useHeldField } from '../../entities/draft/entry-errors'
import { HeldTexts } from '../../entities/draft/held-texts'
import { useContentDraftAutosave } from '../../entities/draft/use-content-draft-autosave'
import { homeEditorLimitsQueryOptions } from '../../entities/home/home-query-options'
import {
  type EditablePageDraft,
  HOME_PAGE_DOCUMENT,
  homePageDraftQueryOptions,
  toDraftEditFromPageEdit,
} from '../../entities/page/page-draft'
import { profileDraftQueryOptions } from '../../entities/profile/profile-draft'
import type { ChapterLimits } from '../../features/page-editor/chapter-editor'
import type { HeldCopies } from '../../features/page-editor/held-labels'
import { PageEditor } from '../../features/page-editor/page-editor'
import { CMS_HOME_MESSAGES } from '../../shared/i18n/cms-home-messages'
import { DEFAULT_LOCALE, type Locale } from '../../shared/i18n/locale'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { CmsPageHeader } from '../../shared/ui/cms/cms-page-header'
import { CmsLoading } from '../../shared/ui/cms/cms-states'
import { DraftHeader } from '../../widgets/draft-header/draft-header'

const PAGES_COPY = CMS_HOME_MESSAGES.pages

/**
 * `/cms/pagine`: Home's chapters, saved as you type, with a preview of the
 * draft on Home and publish.
 */
export function CmsPagesPage() {
  const [locale, setLocale] = useState<Locale>(DEFAULT_LOCALE)
  // Labels held back in each locale, until the page closes: switching locale
  // remounts the editor, and they were never saved.
  const [heldByLocale, setHeldByLocale] = useState<
    Partial<Record<Locale, HeldCopies>>
  >({})
  const draft = useQuery(homePageDraftQueryOptions(locale))
  const limits = useQuery(homeEditorLimitsQueryOptions())
  const profile = useQuery(profileDraftQueryOptions(locale))
  const isError = draft.isError || limits.isError

  // The profile only names the hero: without it the chapters still open.
  if (draft.isSuccess && limits.isSuccess && !profile.isPending) {
    const { titleLine1 = '', titleLine2 = '' } = profile.data?.content ?? {}
    return (
      // Keyed by locale: each locale opens with its own saved values. The
      // refused addresses outlive it, each in its own locale.
      <HeldTexts scope={locale}>
        <PageDraftWorkspace
          key={locale}
          draft={draft.data}
          limits={limits.data}
          heroTitle={`${titleLine1} ${titleLine2}`.trim()}
          locale={locale}
          onLocaleChange={setLocale}
          held={heldByLocale[locale] ?? {}}
          onHeldChange={(held) => {
            setHeldByLocale((current) => ({ ...current, [locale]: held }))
          }}
        />
      </HeldTexts>
    )
  }
  return (
    <>
      <CmsPageHeader
        title={PAGES_COPY.title}
        description={PAGES_COPY.description}
      />
      {isError ? (
        <CmsNotice tone="err">{PAGES_COPY.errorTitle}</CmsNotice>
      ) : (
        <CmsLoading />
      )}
    </>
  )
}

function PageDraftWorkspace({
  draft,
  limits,
  heroTitle,
  locale,
  onLocaleChange,
  held,
  onHeldChange,
}: {
  draft: EditablePageDraft
  limits: ChapterLimits
  heroTitle: string
  locale: Locale
  onLocaleChange: (locale: Locale) => void
  held: HeldCopies
  onHeldChange: (held: HeldCopies) => void
}) {
  const { saveState, queueEdit, retry } = useContentDraftAutosave(
    locale,
    draft.savedAt,
    toDraftEditFromPageEdit,
  )
  // A label held back leaves the rest saved, to preview and publish
  // (PagineLimite): the autosave says so.
  useHeldField(PAGES_COPY.title, Object.keys(held).length > 0)

  return (
    <>
      <DraftHeader
        title={PAGES_COPY.title}
        description={PAGES_COPY.description}
        document={HOME_PAGE_DOCUMENT}
        revision={draft.revision}
        saveState={saveState}
        onRetry={retry}
        locale={{ value: locale, onChange: onLocaleChange }}
        preview={{ document: HOME_PAGE_DOCUMENT, locale }}
      />
      <PageEditor
        initialFields={draft.fields}
        initialContent={draft.content}
        limits={limits}
        heroTitle={heroTitle}
        held={held}
        onHeldChange={onHeldChange}
        onEdit={queueEdit}
      />
    </>
  )
}
