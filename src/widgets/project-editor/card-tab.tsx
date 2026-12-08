import { FormLayout } from '@astryxdesign/core/FormLayout'
import { Heading } from '@astryxdesign/core/Heading'
import { Section } from '@astryxdesign/core/Section'
import { Selector } from '@astryxdesign/core/Selector'
import { Switch } from '@astryxdesign/core/Switch'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import { TextInput } from '@astryxdesign/core/TextInput'

import {
  findChoice,
  PROJECT_KINDS,
  PROJECT_STAGES,
} from '../../entities/project/project-options'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import { MonthYearField } from './month-year-field'
import { PROSE_MODES } from './project-assist-modes'
import type { ProjectTabProps } from './project-tab-props'

const FIELD_COPY = CMS_PROJECT_MESSAGES.fields

const KIND_OPTIONS = PROJECT_KINDS.map((kind) => ({
  value: kind,
  label: CMS_PROJECT_MESSAGES.kinds[kind],
}))
const STAGE_OPTIONS = PROJECT_STAGES.map((stage) => ({
  value: stage,
  label: CMS_PROJECT_MESSAGES.stages[stage],
}))

const LINK_FIELDS = [
  { name: 'repo', label: FIELD_COPY.linkRepo },
  { name: 'npm', label: FIELD_COPY.linkNpm },
  { name: 'live', label: FIELD_COPY.linkLive },
] as const

function PeriodFields({
  fields,
  onFieldsChange,
}: Pick<ProjectTabProps, 'fields' | 'onFieldsChange'>) {
  return (
    <>
      <MonthYearField
        label={FIELD_COPY.startedOn}
        value={fields.startedOn}
        onChange={(startedOn) => {
          onFieldsChange({ startedOn })
        }}
      />
      <Switch
        label={FIELD_COPY.isOngoing}
        value={fields.endedOn === null}
        onChange={(isOngoing) => {
          onFieldsChange({ endedOn: isOngoing ? null : fields.startedOn })
        }}
      />
      {fields.endedOn !== null && (
        <MonthYearField
          label={FIELD_COPY.endedOn}
          value={fields.endedOn}
          onChange={(endedOn) => {
            onFieldsChange({ endedOn })
          }}
        />
      )}
    </>
  )
}

function LinkFields({
  links,
  onChange,
}: {
  links: ProjectTabProps['fields']['links']
  onChange: (links: ProjectTabProps['fields']['links']) => void
}) {
  return (
    <>
      <Heading level={3}>{FIELD_COPY.links}</Heading>
      <Text type="supporting" color="secondary">
        {FIELD_COPY.linksHelp}
      </Text>
      {LINK_FIELDS.map(({ name, label }) => (
        <TextInput
          key={name}
          label={label}
          value={links[name]}
          onChange={(href) => {
            onChange({ ...links, [name]: href })
          }}
        />
      ))}
    </>
  )
}

/**
 * Scheda: what the project is (title, subtitle, kind, stage, period,
 * organization), whether it is reserved or hidden, and its links.
 */
export function CardTab({
  fields,
  content,
  onFieldsChange,
  onContentChange,
  renderAssistant,
}: ProjectTabProps) {
  return (
    <Section>
      <FormLayout>
        <TextInput
          label={FIELD_COPY.title}
          value={content.title}
          onChange={(title) => {
            onContentChange({ title })
          }}
        />
        <TextArea
          label={FIELD_COPY.subtitle}
          value={content.subtitle}
          onChange={(subtitle) => {
            onContentChange({ subtitle })
          }}
        />
        {renderAssistant?.({
          field: 'subtitle',
          modes: PROSE_MODES,
          currentText: content.subtitle,
          onApply: (subtitle) => {
            onContentChange({ subtitle })
          },
        })}
        <Selector
          label={FIELD_COPY.kind}
          options={KIND_OPTIONS}
          value={fields.kind}
          onChange={(value) => {
            const kind = findChoice(PROJECT_KINDS, value)
            if (kind !== undefined) {
              onFieldsChange({ kind })
            }
          }}
        />
        <Selector
          label={FIELD_COPY.stage}
          options={STAGE_OPTIONS}
          value={fields.stage}
          onChange={(value) => {
            const stage = findChoice(PROJECT_STAGES, value)
            if (stage !== undefined) {
              onFieldsChange({ stage })
            }
          }}
        />
        <PeriodFields fields={fields} onFieldsChange={onFieldsChange} />
        <TextInput
          label={FIELD_COPY.organization}
          value={fields.organization}
          onChange={(organization) => {
            onFieldsChange({ organization })
          }}
        />
        <Switch
          label={FIELD_COPY.isReserved}
          description={FIELD_COPY.isReservedHelp}
          value={fields.visibility === 'reserved'}
          onChange={(isReserved) => {
            onFieldsChange({ visibility: isReserved ? 'reserved' : 'public' })
          }}
        />
        <Switch
          label={FIELD_COPY.isHidden}
          description={FIELD_COPY.isHiddenHelp}
          value={fields.isHidden}
          onChange={(isHidden) => {
            onFieldsChange({ isHidden })
          }}
        />
        <LinkFields
          links={fields.links}
          onChange={(links) => {
            onFieldsChange({ links })
          }}
        />
        <Text type="supporting" color="secondary">
          {FIELD_COPY.nextNote}
        </Text>
      </FormLayout>
    </Section>
  )
}
