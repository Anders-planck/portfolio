import { Banner } from '@astryxdesign/core/Banner'
import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'

import { useHeldField } from '../../entities/draft/entry-errors'
import { useContentDraftAutosave } from '../../entities/draft/use-content-draft-autosave'
import { isSavedDraftUsable } from '../../entities/draft/use-draft-autosave'
import { mediaLibraryQueryOptions } from '../../entities/media/media-library-query-options'
import { noteRowsQueryOptions } from '../../entities/note/note-draft'
import { profileDraftQueryOptions } from '../../entities/profile/profile-draft'
import { projectChoicesQueryOptions } from '../../entities/project/project-choices-query-options'
import { usePublishDraft } from '../../entities/release/use-publish-draft'
import {
  type EditableSiteSettingsDraft,
  type SeoPageKey,
  SITE_SETTINGS_DOCUMENT,
  siteSettingsDraftQueryOptions,
  siteSettingsFindingsQueryOptions,
  type SiteSettingsLimits,
  siteSettingsLimitsQueryOptions,
  toDraftEditFromSiteSettingsEdit,
} from '../../entities/site-settings/site-settings-draft'
import { AiAssist } from '../../features/ai-assist/ai-assist'
import type {
  HeldLabels,
  LabelHold,
} from '../../features/site-settings-editor/menu-editor'
import type { ImageChoices } from '../../features/site-settings-editor/seo-types'
import { SiteSettingsEditor } from '../../features/site-settings-editor/site-settings-editor'
import { CMS_SITE_SETTINGS_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { DEFAULT_LOCALE, type Locale } from '../../shared/i18n/locale'
import { BUILT_IN_SEO } from '../../shared/i18n/to-built-in-seo'
import { toMessagesFromLocale } from '../../shared/i18n/to-messages-from-locale'
import { CmsPageHeader } from '../../shared/ui/cms/cms-page-header'
import { DraftHeader } from '../../widgets/draft-header/draft-header'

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

/** What the site says in `locale` where the owner writes nothing. */
function toBuiltInCopy(locale: Locale) {
  const messages = toMessagesFromLocale(locale)
  const { work, notes, careerPath, cv } = messages.navigation
  const toSeo = (page: SeoPageKey) => BUILT_IN_SEO[page](messages)
  return {
    labels: { projects: work, notes, careerPath, cv },
    seo: {
      home: toSeo('home'),
      projects: toSeo('projects'),
      careerPath: toSeo('careerPath'),
      notes: toSeo('notes'),
      project: toSeo('project'),
      note: toSeo('note'),
      notFound: toSeo('notFound'),
    },
  }
}

/**
 * `/cms/navigazione` (Navigazione board): menu, languages, SEO per page and
 * language, and redirects, saved as you type and published as one document.
 */
export function CmsNavigationPage() {
  const [locale, setLocale] = useState<Locale>(DEFAULT_LOCALE)
  // Menu words held back in each locale, until the page closes: switching
  // locale remounts the editor, and they were never saved.
  const [heldLabels, setHeldLabels] = useState<
    Partial<Record<Locale, HeldLabels>>
  >({})
  const draft = useQuery(siteSettingsDraftQueryOptions(locale))
  const limits = useQuery(siteSettingsLimitsQueryOptions())
  const imageChoices = useImageChoices()
  const isError = draft.isError || limits.isError

  return (
    <VStack gap={4} className="gap-4.5">
      {draft.isSuccess && limits.isSuccess ? (
        // Keyed by locale: each locale opens with its own saved SEO texts.
        <SiteSettingsWorkspace
          key={locale}
          draft={draft.data}
          limits={limits.data}
          imageChoices={imageChoices}
          locale={locale}
          onLocaleChange={setLocale}
          labelHold={{
            held: heldLabels[locale] ?? {},
            onHeldChange: (name, label) => {
              setHeldLabels((held) => ({
                ...held,
                [locale]: { ...held[locale], [name]: label ?? undefined },
              }))
            },
          }}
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
  labelHold,
}: {
  draft: EditableSiteSettingsDraft
  limits: SiteSettingsLimits
  imageChoices: ImageChoices
  locale: Locale
  onLocaleChange: (locale: Locale) => void
  labelHold: LabelHold
}) {
  const { saveState, queueEdit, retry } = useContentDraftAutosave(
    locale,
    draft.savedAt,
    toDraftEditFromSiteSettingsEdit,
  )
  // A word held back leaves the rest saved, to publish as it is
  // (NavigazioneLimite): the autosave says so.
  useHeldField(
    COPY.menuSection,
    Object.values(labelHold.held).some((label) => label !== undefined),
  )
  const publishing = usePublishDraft(SITE_SETTINGS_DOCUMENT)
  const profile = useQuery(profileDraftQueryOptions(locale))
  const projects = useQuery(projectChoicesQueryOptions())
  const notes = useQuery(noteRowsQueryOptions())
  const findings = useQuery(siteSettingsFindingsQueryOptions())
  return (
    <>
      <DraftHeader
        publishing={publishing}
        title={COPY.title}
        description={COPY.description}
        document={SITE_SETTINGS_DOCUMENT}
        revision={draft.revision}
        saveState={saveState}
        onRetry={retry}
        locale={{ value: locale, onChange: onLocaleChange }}
      />
      <SiteSettingsEditor
        labelHold={labelHold}
        initialFields={draft.fields}
        initialContent={draft.content}
        builtIn={toBuiltInCopy(locale)}
        localeName={COPY.languageNames[locale]}
        limits={limits}
        imageChoices={imageChoices}
        findings={findings.data ?? []}
        examples={{
          ...(projects.data?.[0]?.title && { project: projects.data[0].title }),
          ...(notes.data?.[0]?.title && { note: notes.data[0].title }),
        }}
        // Said only once Profilo is read.
        isCvMissing={profile.data?.fields.cvMediaId === null}
        isPublishable={isSavedDraftUsable(saveState) && draft.revision !== null}
        renderAssistant={({ page, part, currentText, onApply }) => (
          <AiAssist
            target={{
              kind: 'field',
              ...SITE_SETTINGS_DOCUMENT,
              field: `seo.${page}.${part}`,
              locale,
            }}
            modes={[`seo-${part}`]}
            currentText={currentText}
            onApply={onApply}
            hint={COPY.aiHint}
            modeLabels={COPY.aiModes}
          />
        )}
        onPublish={async () =>
          draft.revision !== null &&
          (await publishing.publishDraft(draft.revision))
        }
        onEdit={queueEdit}
      />
    </>
  )
}
