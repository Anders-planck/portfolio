import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { useQuery } from '@tanstack/react-query'

import { SaveStatus } from '../../entities/draft/save-status'
import { METRICS_OVERVIEW_QUERY_OPTIONS } from '../../entities/metric/metrics-overview-query-options'
import type { EditableProjectDraft } from '../../entities/project/project-draft'
import { AiAssist } from '../../features/ai-assist/ai-assist'
import { PublishDraftButton } from '../../features/publish-draft/publish-draft-button'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import { isLocale, type Locale, LOCALES } from '../../shared/i18n/locale'
import { ProjectEditor } from '../../widgets/project-editor/project-editor'
import { useProjectAutosave } from '../../widgets/project-editor/use-project-autosave'
import { ProjectChecks } from './project-checks'

const EDITOR_COPY = CMS_PROJECT_MESSAGES.editor

/**
 * One locale of a project: the tabbed form with its autosave, and beside it
 * the rules the draft breaks and publish. The locale switch and publish wait
 * until every edit is saved, so they act on the draft the owner sees.
 */
export function ProjectWorkspace({
  projectKey,
  draft,
  locale,
  onLocaleChange,
}: {
  projectKey: string
  draft: EditableProjectDraft
  locale: Locale
  onLocaleChange: (locale: Locale) => void
}) {
  const { saveState, queueEdit, retry } = useProjectAutosave(
    projectKey,
    locale,
    draft.savedAt,
  )
  const isEverythingSaved = saveState.kind === 'saved'
  const metrics = useQuery(METRICS_OVERVIEW_QUERY_OPTIONS)

  return (
    <VStack gap={6}>
      <Heading level={1}>
        {draft.content.title === ''
          ? EDITOR_COPY.untitled
          : draft.content.title}
      </Heading>
      <HStack gap={4} align="center" justify="between" wrap="wrap">
        <SegmentedControl
          label={CMS_MESSAGES.locale.label}
          value={locale}
          isDisabled={!isEverythingSaved}
          onChange={(value) => {
            if (isLocale(value)) {
              onLocaleChange(value)
            }
          }}
        >
          {LOCALES.map((entry) => (
            <SegmentedControlItem
              key={entry}
              value={entry}
              label={CMS_MESSAGES.locale.names[entry]}
            />
          ))}
        </SegmentedControl>
        <SaveStatus saveState={saveState} onRetry={retry} />
      </HStack>
      <VStack gap={8} className="lg:grid lg:grid-cols-3">
        <VStack className="lg:col-span-2">
          <ProjectEditor
            initialFields={draft.fields}
            initialContent={draft.content}
            onEdit={queueEdit}
            metricChoices={metrics.data?.metrics ?? []}
            renderAssistant={({ field, modes, currentText, onApply }) => (
              <AiAssist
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
              />
            )}
          />
        </VStack>
        <VStack gap={4}>
          <Card padding={5}>
            <VStack gap={3}>
              <Heading level={2}>{EDITOR_COPY.publicationSection}</Heading>
              <PublishDraftButton
                document={{ collection: 'project', key: projectKey }}
                revision={draft.revision}
                isDisabled={!isEverythingSaved}
              />
            </VStack>
          </Card>
          <Card padding={5}>
            <VStack gap={3}>
              <Heading level={2}>{EDITOR_COPY.checksSection}</Heading>
              <ProjectChecks projectKey={projectKey} />
            </VStack>
          </Card>
        </VStack>
      </VStack>
    </VStack>
  )
}
