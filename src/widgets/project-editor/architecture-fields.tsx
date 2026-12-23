import { Button } from '@astryxdesign/core/Button'
import { Grid } from '@astryxdesign/core/Grid'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Switch } from '@astryxdesign/core/Switch'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import { TextInput } from '@astryxdesign/core/TextInput'

import type { ProjectArchitectureStep } from '../../entities/project/project-draft'
import { MAX_PROJECT_LIST_ITEMS } from '../../entities/project/project-options'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import { CmsBox } from '../../shared/ui/cms/cms-box'
import { CmsIcon } from '../../shared/ui/cms/cms-icon'
import { ColorChoice } from './color-choice'
import type { ProjectTabProps } from './project-tab-props'
import { RemoveButton } from './remove-button'
import { useListRowIds } from './use-list-row-ids'

const FIELD_COPY = CMS_PROJECT_MESSAGES.fields

/** A tag may also follow the slab (stored empty) or wear a neutral veil. */
const OTHER_TINTS = [
  { value: 'slab', label: FIELD_COPY.tintFromSlab },
  { value: 'neutral', label: CMS_PROJECT_MESSAGES.colors.neutral },
] as const

function StepBox({
  step,
  position,
  onChange,
  onRemove,
}: {
  step: ProjectArchitectureStep
  position: number
  onChange: (step: ProjectArchitectureStep) => void
  onRemove: () => void
}) {
  return (
    <CmsBox>
      <VStack
        className="gap-2.5"
        width="100%"
        role="group"
        aria-label={FIELD_COPY.stepNumber(position)}
      >
        <HStack justify="between" align="center">
          <Text type="body" size="sm" weight="semibold">
            {FIELD_COPY.stepNumber(position)}
          </Text>
          <RemoveButton
            label={FIELD_COPY.removeStep(
              step.title === '' ? FIELD_COPY.untitledStep : step.title,
            )}
            onClick={onRemove}
          />
        </HStack>
        <Grid columns={2} gap={3}>
          <TextInput
            label={FIELD_COPY.stepTitle}
            aria-label={FIELD_COPY.stepNumber(position)}
            value={step.title}
            onChange={(title) => {
              onChange({ ...step, title })
            }}
          />
          <TextInput
            label={FIELD_COPY.stepDetail}
            aria-label={FIELD_COPY.stepDetailOf(position)}
            value={step.detail}
            onChange={(detail) => {
              onChange({ ...step, detail })
            }}
          />
        </Grid>
        <Switch
          label={FIELD_COPY.stepEmphasis}
          labelPosition="start"
          labelSpacing="spread"
          width="100%"
          // The row is the switch’s own height, as on the board.
          className="min-h-0"
          value={step.isEmphasis}
          onChange={(isEmphasis) => {
            onChange({ ...step, isEmphasis })
          }}
        />
      </VStack>
    </CmsBox>
  )
}

function StepList({ content, onContentChange }: ProjectTabProps) {
  const steps = content.architecture
  const { rowIds, addRowId, removeRowId } = useListRowIds(steps.length)
  return (
    <>
      {steps.length === 0 && <Text type="body">{FIELD_COPY.stepsEmpty}</Text>}
      {steps.map((step, index) => (
        <StepBox
          key={rowIds[index]}
          step={step}
          position={index + 1}
          onChange={(changed) => {
            onContentChange({
              architecture: steps.map((old, at) =>
                at === index ? changed : old,
              ),
            })
          }}
          onRemove={() => {
            removeRowId(index)
            onContentChange({
              architecture: steps.filter((_, at) => at !== index),
            })
          }}
        />
      ))}
      {steps.length < MAX_PROJECT_LIST_ITEMS && (
        <Button
          className="shrink-0 self-start"
          icon={<CmsIcon name="plus" />}
          label={FIELD_COPY.addStep}
          onClick={() => {
            addRowId()
            onContentChange({
              architecture: [
                ...steps,
                { title: '', detail: '', isEmphasis: false },
              ],
            })
          }}
        />
      )}
    </>
  )
}

/** The second chapter: the steps of the stack, a note and the last step's tint. */
export function ArchitectureFields(props: ProjectTabProps) {
  const { fields, content, onFieldsChange, onContentChange } = props
  return (
    <>
      <StepList {...props} />
      <TextArea
        label={FIELD_COPY.architectureNote}
        rows={2}
        value={content.architectureNote}
        onChange={(architectureNote) => {
          onContentChange({ architectureNote })
        }}
      />
      <ColorChoice<'slab' | 'neutral'>
        label={FIELD_COPY.lastStepColorToken}
        value={fields.lastStepColorToken || 'slab'}
        others={OTHER_TINTS}
        onChange={(tint) => {
          onFieldsChange({ lastStepColorToken: tint === 'slab' ? '' : tint })
        }}
      />
    </>
  )
}
