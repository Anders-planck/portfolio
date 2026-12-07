import { FormLayout } from '@astryxdesign/core/FormLayout'
import { Heading } from '@astryxdesign/core/Heading'
import { Section } from '@astryxdesign/core/Section'
import { Switch } from '@astryxdesign/core/Switch'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import { TextInput } from '@astryxdesign/core/TextInput'

import type { ProjectArchitectureStep } from '../../entities/project/project-draft'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import { ListEditor } from './list-editor'
import type { ProjectTabProps } from './project-tab-props'

const FIELD_COPY = CMS_PROJECT_MESSAGES.fields

/** The most steps or limits a project holds (the draft save's limit). */
const MAX_LIST_ITEMS = 8

function LimitsList({
  limits,
  onChange,
}: {
  limits: readonly string[]
  onChange: (limits: string[]) => void
}) {
  return (
    <ListEditor<string>
      title={FIELD_COPY.limitsTitle}
      items={limits}
      maxItems={MAX_LIST_ITEMS}
      emptyText={FIELD_COPY.limitsEmpty}
      addLabel={FIELD_COPY.addLimit}
      toRemoveLabel={(limit) =>
        FIELD_COPY.removeLimit(limit === '' ? FIELD_COPY.untitledLimit : limit)
      }
      createItem={() => ''}
      renderRow={(limit, replaceLimit) => (
        <TextInput
          label={FIELD_COPY.limit}
          value={limit}
          onChange={replaceLimit}
        />
      )}
      onChange={onChange}
    />
  )
}

/**
 * Capitoli: the copy of the project's chapters after the opening: the
 * problem, the architecture (steps and a note), the limits and what was
 * learned. The AI chapter has its own tab.
 */
export function ChaptersTab({ content, onContentChange }: ProjectTabProps) {
  return (
    <Section>
      <FormLayout>
        <Text type="supporting" color="secondary">
          {FIELD_COPY.chaptersNote}
        </Text>
        <TextInput
          label={FIELD_COPY.problemTitle}
          value={content.problemTitle}
          onChange={(problemTitle) => {
            onContentChange({ problemTitle })
          }}
        />
        <TextArea
          label={FIELD_COPY.problem}
          value={content.problem}
          rows={6}
          onChange={(problem) => {
            onContentChange({ problem })
          }}
        />
        <Heading level={2}>{FIELD_COPY.architectureTitle}</Heading>
        <ListEditor<ProjectArchitectureStep>
          title={FIELD_COPY.stepTitle}
          items={content.architecture}
          maxItems={MAX_LIST_ITEMS}
          emptyText={FIELD_COPY.stepsEmpty}
          addLabel={FIELD_COPY.addStep}
          toRemoveLabel={(step) =>
            FIELD_COPY.removeStep(
              step.title === '' ? FIELD_COPY.untitledStep : step.title,
            )
          }
          createItem={() => ({ title: '', detail: '', isEmphasis: false })}
          renderRow={(step, replaceStep) => (
            <>
              <TextInput
                label={FIELD_COPY.stepTitle}
                value={step.title}
                onChange={(title) => {
                  replaceStep({ ...step, title })
                }}
              />
              <TextInput
                label={FIELD_COPY.stepDetail}
                value={step.detail}
                onChange={(detail) => {
                  replaceStep({ ...step, detail })
                }}
              />
              <Switch
                label={FIELD_COPY.stepEmphasis}
                value={step.isEmphasis}
                onChange={(isEmphasis) => {
                  replaceStep({ ...step, isEmphasis })
                }}
              />
            </>
          )}
          onChange={(architecture) => {
            onContentChange({ architecture })
          }}
        />
        <TextArea
          label={FIELD_COPY.architectureNote}
          value={content.architectureNote}
          onChange={(architectureNote) => {
            onContentChange({ architectureNote })
          }}
        />
        <LimitsList
          limits={content.limits}
          onChange={(limits) => {
            onContentChange({ limits })
          }}
        />
        <TextArea
          label={FIELD_COPY.learned}
          description={FIELD_COPY.learnedHelp}
          value={content.learned}
          onChange={(learned) => {
            onContentChange({ learned })
          }}
        />
      </FormLayout>
    </Section>
  )
}
