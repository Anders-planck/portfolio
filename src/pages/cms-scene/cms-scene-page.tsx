import { Banner } from '@astryxdesign/core/Banner'
import { Text } from '@astryxdesign/core/Text'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'

import { toChapterNumber } from '../../entities/chapter/to-chapter-number'
import { toChapterShortName } from '../../entities/chapter/to-chapter-short-name'
import { useHeldField } from '../../entities/draft/entry-errors'
import { useContentDraftAutosave } from '../../entities/draft/use-content-draft-autosave'
import { isSavedDraftUsable } from '../../entities/draft/use-draft-autosave'
import {
  type HomeEditorLimits,
  homeEditorLimitsQueryOptions,
} from '../../entities/home/home-query-options'
import {
  type EditablePageDraft,
  homePageDraftQueryOptions,
  toChapterCopies,
} from '../../entities/page/page-draft'
import {
  type ProjectChoice,
  projectChoicesQueryOptions,
} from '../../entities/project/project-choices-query-options'
import { usePublishDraft } from '../../entities/release/use-publish-draft'
import {
  type EditableSceneDraft,
  HOME_SCENE_DOCUMENT,
  homeSceneDraftQueryOptions,
  toDraftEditFromSceneEdit,
} from '../../entities/scene/scene-draft'
import { BLOCK_REST_YAW_DEG } from '../../features/block/block-pose'
import { BLOCK_SIZES_REM } from '../../features/block/block-size'
import {
  type SceneChapter,
  SceneEditor,
} from '../../features/scene-editor/scene-editor'
import type {
  FaceLabels,
  FaceYears,
  SceneHold,
} from '../../features/scene-editor/use-scene-values'
import { CMS_HOME_MESSAGES } from '../../shared/i18n/cms-home-messages'
import { DEFAULT_LOCALE, type Locale } from '../../shared/i18n/locale'
import { CmsPageHeader } from '../../shared/ui/cms/cms-page-header'
import { DraftHeader } from '../../widgets/draft-header/draft-header'

const SCENE_COPY = CMS_HOME_MESSAGES.scene

/** What the preview draws is Home's own: its box sizes and its rest turn. */
const SITE_BLOCK = {
  sizes: BLOCK_SIZES_REM,
  restYawDeg: BLOCK_REST_YAW_DEG,
}

/**
 * The page's chapters named by their short name in the locale on screen, by
 * their number where the locale has none: a key is not a name.
 */
function toSceneChaptersFromPage(page: EditablePageDraft): SceneChapter[] {
  return toChapterCopies(page.fields, page.content).map((copy, index) => ({
    key: copy.chapterKey,
    name:
      toChapterShortName(copy) ||
      SCENE_COPY.unnamedChapter(toChapterNumber(index)),
  }))
}

/**
 * `/cms/scena` (cms-scena): Home's Block, saved as you type, with a preview
 * of the draft on Home and publish. Chapters come from Pagine e capitoli,
 * projects from Progetti.
 */
export function CmsScenePage() {
  const [locale, setLocale] = useState<Locale>(DEFAULT_LOCALE)
  // Labels held back in each locale, until the page closes: switching locale
  // remounts the editor, and they were never saved.
  const [heldLabels, setHeldLabels] = useState<
    Partial<Record<Locale, FaceLabels>>
  >({})
  const [heldYears, setHeldYears] = useState<FaceYears>({})
  const scene = useQuery(homeSceneDraftQueryOptions(locale))
  const page = useQuery(homePageDraftQueryOptions(locale))
  const projects = useQuery(projectChoicesQueryOptions())
  const limits = useQuery(homeEditorLimitsQueryOptions())
  const reads = [scene, page, projects, limits]
  const isPending = reads.some((read) => read.isPending)
  const isError = reads.some((read) => read.isError)

  const header = { title: SCENE_COPY.title }
  if (isError) {
    return (
      <>
        <CmsPageHeader {...header} description={SCENE_COPY.description} />
        <Banner status="error" title={SCENE_COPY.errorTitle} />
      </>
    )
  }
  return scene.isSuccess &&
    page.isSuccess &&
    projects.isSuccess &&
    limits.isSuccess ? (
    // Keyed by locale: each locale opens with its own saved values.
    <SceneDraftWorkspace
      key={locale}
      draft={scene.data}
      chapters={toSceneChaptersFromPage(page.data)}
      projects={projects.data}
      limits={limits.data.scene}
      locale={locale}
      onLocaleChange={setLocale}
      hold={{
        labels: heldLabels[locale] ?? null,
        onLabelsChange: (labels) => {
          setHeldLabels((held) => ({ ...held, [locale]: labels ?? undefined }))
        },
        years: heldYears,
        onYearsChange: setHeldYears,
      }}
    />
  ) : (
    <>
      <CmsPageHeader {...header} description={SCENE_COPY.description} />
      <Text type="body" role="status">
        {isPending ? SCENE_COPY.loading : ''}
      </Text>
    </>
  )
}

function SceneDraftWorkspace({
  draft,
  chapters,
  projects,
  limits,
  locale,
  onLocaleChange,
  hold,
}: {
  draft: EditableSceneDraft
  chapters: SceneChapter[]
  projects: ProjectChoice[]
  limits: HomeEditorLimits['scene']
  locale: Locale
  onLocaleChange: (locale: Locale) => void
  hold: SceneHold
}) {
  const { saveState, queueEdit, retry } = useContentDraftAutosave(
    locale,
    draft.savedAt,
    toDraftEditFromSceneEdit,
  )

  const publishing = usePublishDraft(HOME_SCENE_DOCUMENT)
  const [isYearInError, setYearInError] = useState(false)
  // A field in error is held back, the rest is saved and can be published
  // (ScenaLimite): the autosave says so.
  useHeldField(
    SCENE_COPY.title,
    isYearInError || hold.labels !== null || Object.keys(hold.years).length > 0,
  )

  return (
    <>
      <DraftHeader
        publishing={publishing}
        title={SCENE_COPY.title}
        description={SCENE_COPY.description}
        document={HOME_SCENE_DOCUMENT}
        revision={draft.revision}
        saveState={saveState}
        onRetry={retry}
        locale={{ value: locale, onChange: onLocaleChange }}
        preview={{ document: HOME_SCENE_DOCUMENT, locale }}
      />
      <SceneEditor
        siteBlock={SITE_BLOCK}
        initialFields={draft.fields}
        initialContent={draft.content}
        projects={projects}
        chapters={chapters}
        limits={limits}
        isPublishable={isSavedDraftUsable(saveState) && draft.revision !== null}
        onErrorChange={setYearInError}
        hold={hold}
        onPublish={async () =>
          draft.revision !== null &&
          (await publishing.publishDraft(draft.revision))
        }
        onEdit={queueEdit}
      />
    </>
  )
}
