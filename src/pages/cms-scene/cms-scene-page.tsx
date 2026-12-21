import { Banner } from '@astryxdesign/core/Banner'
import { Heading } from '@astryxdesign/core/Heading'
import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'

import { toChapterShortName } from '../../entities/chapter/to-chapter-short-name'
import { useContentDraftAutosave } from '../../entities/draft/use-content-draft-autosave'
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
import {
  type EditableSceneDraft,
  HOME_SCENE_DOCUMENT,
  homeSceneDraftQueryOptions,
  toDraftEditFromSceneEdit,
} from '../../entities/scene/scene-draft'
import {
  type SceneChapter,
  SceneEditor,
} from '../../features/scene-editor/scene-editor'
import { CMS_HOME_MESSAGES } from '../../shared/i18n/cms-home-messages'
import { DEFAULT_LOCALE, type Locale } from '../../shared/i18n/locale'
import { DraftToolbar } from '../../widgets/draft-toolbar/draft-toolbar'

const SCENE_COPY = CMS_HOME_MESSAGES.scene

/** The page's chapters named by their short name in the locale on screen. */
function toSceneChaptersFromPage(page: EditablePageDraft): SceneChapter[] {
  return toChapterCopies(page.fields, page.content).map((copy) => ({
    key: copy.chapterKey,
    name:
      toChapterShortName(copy) === ''
        ? copy.chapterKey
        : toChapterShortName(copy),
  }))
}

/**
 * `/cms/scena` (cms-scena): Home's Block, saved as you type, with a preview
 * of the draft on Home and publish. Chapters come from Pagine e capitoli,
 * projects from Progetti.
 */
export function CmsScenePage() {
  const [locale, setLocale] = useState<Locale>(DEFAULT_LOCALE)
  const scene = useQuery(homeSceneDraftQueryOptions(locale))
  const page = useQuery(homePageDraftQueryOptions(locale))
  const projects = useQuery(projectChoicesQueryOptions())
  const limits = useQuery(homeEditorLimitsQueryOptions())
  const reads = [scene, page, projects, limits]
  const isPending = reads.some((read) => read.isPending)
  const isError = reads.some((read) => read.isError)

  return (
    <VStack gap={6}>
      <VStack gap={2}>
        <Heading level={1}>{SCENE_COPY.title}</Heading>
        <Text type="body" as="p">
          {SCENE_COPY.description}
        </Text>
      </VStack>
      {isPending && !isError && (
        <Text type="body" role="status">
          {SCENE_COPY.loading}
        </Text>
      )}
      {isError && <Banner status="error" title={SCENE_COPY.errorTitle} />}
      {scene.isSuccess &&
        page.isSuccess &&
        projects.isSuccess &&
        limits.isSuccess && (
          // Keyed by locale: each locale opens with its own saved values.
          <SceneDraftWorkspace
            key={locale}
            draft={scene.data}
            chapters={toSceneChaptersFromPage(page.data)}
            projects={projects.data}
            limits={limits.data.scene}
            locale={locale}
            onLocaleChange={setLocale}
          />
        )}
    </VStack>
  )
}

function SceneDraftWorkspace({
  draft,
  chapters,
  projects,
  limits,
  locale,
  onLocaleChange,
}: {
  draft: EditableSceneDraft
  chapters: SceneChapter[]
  projects: ProjectChoice[]
  limits: HomeEditorLimits['scene']
  locale: Locale
  onLocaleChange: (locale: Locale) => void
}) {
  const { saveState, queueEdit, retry } = useContentDraftAutosave(
    locale,
    draft.savedAt,
    toDraftEditFromSceneEdit,
  )

  return (
    <VStack gap={6}>
      <DraftToolbar
        document={HOME_SCENE_DOCUMENT}
        locale={locale}
        revision={draft.revision}
        saveState={saveState}
        onLocaleChange={onLocaleChange}
        onRetry={retry}
      />
      <SceneEditor
        initialFields={draft.fields}
        initialContent={draft.content}
        projects={projects}
        chapters={chapters}
        limits={limits}
        onEdit={queueEdit}
      />
    </VStack>
  )
}
