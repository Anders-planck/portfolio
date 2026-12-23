import { useQuery } from '@tanstack/react-query'

import { api } from '../../../convex/_generated/api'
import { METRICS_OVERVIEW_QUERY_OPTIONS } from '../../entities/metric/metrics-overview-query-options'
import type { EditableProjectDraft } from '../../entities/project/project-draft'
import { PublishOutcomeBanner } from '../../entities/release/publish-outcome-banner'
import { usePublishDraft } from '../../entities/release/use-publish-draft'
import { AiAssist } from '../../features/ai-assist/ai-assist'
import { convexQueryOptions } from '../../shared/convex/convex-query-options'
import type { Locale } from '../../shared/i18n/locale'
import { toChangedSections } from '../../widgets/project-editor/changed-sections'
import { ProjectEditor } from '../../widgets/project-editor/project-editor'
import type { ProjectSectionId } from '../../widgets/project-editor/to-project-sections'
import { useProjectAutosave } from '../../widgets/project-editor/use-project-autosave'
import { ProjectHeader } from './project-header'
import { useChecksSection } from './use-checks-section'

const PENDING_QUERY_OPTIONS = convexQueryOptions(
  api.publishing.getPendingChanges,
  {},
)

/**
 * The sections where the draft differs from the site; none for a project
 * never published, where everything would.
 */
function useChangedSections(projectKey: string): ReadonlySet<string> {
  const pending = useQuery(PENDING_QUERY_OPTIONS)
  const document = pending.data?.documents.find(
    ({ collection, key }) => collection === 'project' && key === projectKey,
  )
  return toChangedSections(
    document === undefined || document.isNew
      ? []
      : document.changes.map(({ field }) => field),
  )
}

/** One locale of a project: the header, the form with its autosave and publish. */
export function ProjectWorkspace({
  projectKey,
  draft,
  locale,
  onLocaleChange,
  openId,
  onOpenChange,
}: {
  projectKey: string
  draft: EditableProjectDraft
  locale: Locale
  onLocaleChange: (locale: Locale) => void
  openId: ProjectSectionId | null
  onOpenChange: (openId: ProjectSectionId | null) => void
}) {
  const { saveState, queueEdit, retry } = useProjectAutosave(
    projectKey,
    locale,
    draft.savedAt,
  )
  const metrics = useQuery(METRICS_OVERVIEW_QUERY_OPTIONS)
  const changed = useChangedSections(projectKey)
  const { publishState, publishDraft } = usePublishDraft({
    collection: 'project',
    key: projectKey,
  })
  const { revision } = draft
  const isPublishDisabled = saveState.kind !== 'saved' || revision === null
  const onPublish = async () => {
    if (revision !== null) {
      await publishDraft(revision)
    }
  }
  const notice = <PublishOutcomeBanner publishState={publishState} />
  const checks = useChecksSection({
    projectKey,
    isPublishDisabled,
    onPublish,
    notice: openId === 'checks' ? notice : null,
  })

  return (
    <>
      <ProjectHeader
        projectKey={projectKey}
        title={draft.content.title}
        locale={locale}
        onLocaleChange={onLocaleChange}
        saveState={saveState}
        onRetry={retry}
        isPublishDisabled={isPublishDisabled}
        onPublish={onPublish}
      />
      {openId !== 'checks' && notice}
      <ProjectEditor
        initialFields={draft.fields}
        initialContent={draft.content}
        onEdit={queueEdit}
        isSaved={saveState.kind === 'saved'}
        metricChoices={metrics.data?.metrics ?? []}
        address={{ projectKey, locale }}
        openId={openId}
        onOpenChange={onOpenChange}
        changed={changed}
        checks={checks}
        renderAssistant={({ field, modes, currentText, hint, onApply }) => (
          <AiAssist
            // One per field: a section may hold two.
            key={field}
            target={{
              kind: 'field',
              collection: 'project',
              key: projectKey,
              field,
              locale,
            }}
            modes={modes}
            currentText={currentText}
            onApply={onApply}
            {...(hint === undefined ? {} : { hint })}
          />
        )}
      />
    </>
  )
}
