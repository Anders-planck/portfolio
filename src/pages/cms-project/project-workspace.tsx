import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'

import { api } from '../../../convex/_generated/api'
import { useHeldField } from '../../entities/draft/entry-errors'
import {
  isSavedDraftUsable,
  type SaveState,
} from '../../entities/draft/use-draft-autosave'
import { METRICS_OVERVIEW_QUERY_OPTIONS } from '../../entities/metric/metrics-overview-query-options'
import { aiShareQueryOptions } from '../../entities/project/ai-share-query-options'
import type {
  EditableProjectDraft,
  ProjectFields,
} from '../../entities/project/project-draft'
import { PublishOutcomeBanner } from '../../entities/release/publish-outcome-banner'
import { usePublishDraft } from '../../entities/release/use-publish-draft'
import { AiAssist } from '../../features/ai-assist/ai-assist'
import { convexQueryOptions } from '../../shared/convex/convex-query-options'
import type { Locale } from '../../shared/i18n/locale'
import { toChangedSections } from '../../widgets/project-editor/changed-sections'
import { ProjectEditor } from '../../widgets/project-editor/project-editor'
import type { HeldScopes } from '../../widgets/project-editor/project-tab-props'
import type { ProjectSectionId } from '../../widgets/project-editor/to-project-sections'
import { useProjectAutosave } from '../../widgets/project-editor/use-project-autosave'
import { ProjectHeader } from './project-header'
import { useChecksSection } from './use-checks-section'
import { useFieldMarks } from './use-field-marks'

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
    document === undefined || document.change === 'new'
      ? []
      : document.changes.map(({ field }) => field),
  )
}

/** Publishing what is saved of the project, and what the last publish said. */
function useProjectPublish(
  projectKey: string,
  revision: number | null,
  saveState: SaveState,
) {
  const { publishState, publishDraft } = usePublishDraft({
    collection: 'project',
    key: projectKey,
  })
  return {
    isPublishDisabled: !isSavedDraftUsable(saveState) || revision === null,
    onPublish: async () => {
      if (revision !== null) {
        await publishDraft(revision)
      }
    },
    publishState,
    notice: <PublishOutcomeBanner publishState={publishState} />,
  }
}

/**
 * The held text this locale shows: its own and the shared. A translated
 * field's text is held in its locale, as it is saved; held text is never
 * saved, and the status says so even with its section shut.
 */
function useLocaleHold({
  held,
  onHold,
  locale,
  content,
}: {
  held: HeldScopes
  onHold: (scope: keyof HeldScopes, field: string, text: string | null) => void
  locale: Locale
  content: EditableProjectDraft['content']
}) {
  const shown = { ...held.shared, ...held[locale] }
  const fields = Object.keys(shown)
  useHeldField(fields.join(', '), fields.length > 0)
  return {
    held: shown,
    onHold: (field: string, text: string | null) => {
      const isTranslated = (field.split('.')[0] ?? '') in content
      onHold(isTranslated ? locale : 'shared', field, text)
    },
  }
}

/** One locale of a project: the header, the form with its autosave and publish. */
export function ProjectWorkspace({
  projectKey,
  draft,
  locale,
  onLocaleChange,
  openId,
  onOpenChange,
  held,
  onHold,
}: {
  projectKey: string
  draft: EditableProjectDraft
  locale: Locale
  onLocaleChange: (locale: Locale) => void
  openId: ProjectSectionId | null
  onOpenChange: (openId: ProjectSectionId | null) => void
  /** Text the fields refuse, kept by the page across locales. */
  held: HeldScopes
  onHold: (scope: keyof HeldScopes, field: string, text: string | null) => void
}) {
  const { saveState, queueEdit, retry } = useProjectAutosave(
    projectKey,
    locale,
    draft.savedAt,
  )
  const hold = useLocaleHold({ held, onHold, locale, content: draft.content })
  const metrics = useQuery(METRICS_OVERVIEW_QUERY_OPTIONS)
  const changed = useChangedSections(projectKey)
  // The two metrics as last picked: the preview does not wait for the save.
  const [pickedShare, setPickedShare] = useState<ProjectFields['aiShare']>()
  const aiShare = useQuery(
    aiShareQueryOptions(pickedShare ?? draft.fields.aiShare),
  )
  const { isPublishDisabled, onPublish, publishState, notice } =
    useProjectPublish(projectKey, draft.revision, saveState)
  const marks = useFieldMarks({ projectKey, locale, onOpenChange })
  const checks = useChecksSection({
    projectKey,
    locale,
    onReachField: marks.reachField,
    isPublishDisabled,
    onPublish,
    publishState: openId === 'checks' ? publishState : { kind: 'idle' },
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
        onEdit={(edit) => {
          if (edit.fields?.aiShare) {
            setPickedShare(edit.fields.aiShare)
          }
          queueEdit(edit)
        }}
        isSaved={saveState.kind === 'saved'}
        metricChoices={metrics.data?.metrics ?? []}
        aiShare={aiShare.data ?? null}
        address={{ projectKey, locale }}
        openId={openId}
        onOpenChange={marks.openSection}
        changed={changed}
        checks={checks}
        fieldErrors={marks.fieldErrors}
        reachedField={marks.reachedField}
        held={hold.held}
        onHold={hold.onHold}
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
