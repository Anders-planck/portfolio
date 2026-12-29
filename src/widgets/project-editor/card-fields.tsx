import { Grid } from '@astryxdesign/core/Grid'
import { Heading } from '@astryxdesign/core/Heading'
import { Selector } from '@astryxdesign/core/Selector'
import { VStack } from '@astryxdesign/core/Stack'
import { Switch } from '@astryxdesign/core/Switch'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import { TextInput } from '@astryxdesign/core/TextInput'

import {
  findChoice,
  PROJECT_KINDS,
  PROJECT_STAGES,
} from '../../entities/project/project-options'
import { CMS_DATE_MESSAGES } from '../../shared/i18n/cms-date-messages'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import { isSafeHref } from '../../shared/router/is-safe-href'
import { CmsBox } from '../../shared/ui/cms/cms-box'
import { CheckedTextInput } from './checked-text-input'
import { MonthYearField } from './month-year-field'
import { PROSE_MODES } from './project-assist-modes'
import type { ProjectTabProps } from './project-tab-props'

const FIELD_COPY = CMS_PROJECT_MESSAGES.fields
const FINDING_COPY = CMS_MESSAGES.checks.findings

const KIND_OPTIONS = PROJECT_KINDS.map((kind) => ({
  value: kind,
  label: CMS_PROJECT_MESSAGES.kinds[kind],
}))
const STAGE_OPTIONS = PROJECT_STAGES.map((stage) => ({
  value: stage,
  label: CMS_PROJECT_MESSAGES.stages[stage],
}))

const LINK_FIELDS = [
  {
    name: 'repo',
    label: FIELD_COPY.linkRepo,
    placeholder: FIELD_COPY.linkRepoPlaceholder,
  },
  {
    name: 'npm',
    label: FIELD_COPY.linkNpm,
    placeholder: FIELD_COPY.linkNpmPlaceholder,
  },
  { name: 'live', label: FIELD_COPY.linkLive, placeholder: '' },
] as const

function ChoiceFields({ fields, onFieldsChange }: ProjectTabProps) {
  return (
    <>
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
    </>
  )
}

/** The hold of one date's year, as its field takes it. */
function toYearHold(
  { held, onHold }: Pick<ProjectTabProps, 'held' | 'onHold'>,
  date: 'startedOn' | 'endedOn',
) {
  const field = `${date}.year`
  const text = held?.[field]
  return {
    heldYear: text === undefined ? undefined : Number(text),
    onYearHold: (year: number | null) => {
      onHold?.(field, year === null ? null : String(year))
    },
  }
}

function DateFields(props: ProjectTabProps) {
  const { fields, onFieldsChange, fieldErrors, reachedField } = props
  return (
    <>
      <MonthYearField
        label={FIELD_COPY.startedOn}
        value={fields.startedOn}
        onChange={(startedOn) => {
          onFieldsChange({ startedOn })
        }}
        {...toYearHold(props, 'startedOn')}
      />
      {fields.endedOn !== null && (
        <MonthYearField
          label={FIELD_COPY.endedOn}
          value={fields.endedOn}
          onChange={(endedOn) => {
            onFieldsChange({ endedOn })
          }}
          {...toYearHold(props, 'endedOn')}
          // Controlli's only block on the end: it comes before the start.
          {...(fieldErrors?.['endedOn.year'] !== undefined && {
            yearBlock: CMS_DATE_MESSAGES.endBeforeStart(fields.startedOn),
          })}
          isYearReached={reachedField === 'endedOn.year'}
        />
      )}
    </>
  )
}

/** Kind, stage and the period, in the boards' two columns. */
function PeriodFields(props: ProjectTabProps) {
  const { fields, onFieldsChange, onHold } = props
  return (
    <>
      <Grid columns={2} gap={3}>
        <ChoiceFields {...props} />
        <DateFields {...props} />
      </Grid>
      <Switch
        label={FIELD_COPY.isOngoing}
        description={FIELD_COPY.isOngoingHelp}
        labelPosition="start"
        labelSpacing="spread"
        width="100%"
        // The scrolling panel would squeeze it under its two lines.
        className="shrink-0"
        value={fields.endedOn === null}
        onChange={(isOngoing) => {
          // An end that goes away takes its refused year with it.
          if (isOngoing) {
            onHold?.('endedOn.year', null)
          }
          onFieldsChange({ endedOn: isOngoing ? null : fields.startedOn })
        }}
      />
    </>
  )
}

function VisibilityFields({ fields, onFieldsChange }: ProjectTabProps) {
  return (
    <CmsBox>
      <VStack gap={3} width="100%">
        <Switch
          label={FIELD_COPY.isReserved}
          description={FIELD_COPY.isReservedHelp}
          labelPosition="start"
          labelSpacing="spread"
          width="100%"
          value={fields.visibility === 'reserved'}
          onChange={(isReserved) => {
            onFieldsChange({ visibility: isReserved ? 'reserved' : 'public' })
          }}
        />
        <Switch
          label={FIELD_COPY.isHidden}
          description={FIELD_COPY.isHiddenHelp}
          labelPosition="start"
          labelSpacing="spread"
          width="100%"
          value={fields.isHidden}
          onChange={(isHidden) => {
            onFieldsChange({ isHidden })
          }}
        />
      </VStack>
    </CmsBox>
  )
}

function LinkFields(props: ProjectTabProps) {
  const { fields, onFieldsChange } = props
  return (
    <>
      <Heading level={3}>{FIELD_COPY.links}</Heading>
      {LINK_FIELDS.map(({ name, label, placeholder }) => (
        <CheckedTextInput
          key={name}
          {...props}
          field={`links.${name}`}
          label={label}
          placeholder={placeholder}
          description={name === 'live' ? FIELD_COPY.linksHelp : undefined}
          value={fields.links[name]}
          isAccepted={isSafeHref}
          refusal={FINDING_COPY['unsafe-address']}
          onAccept={(href) => {
            onFieldsChange({ links: { ...fields.links, [name]: href } })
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
export function CardFields(props: ProjectTabProps) {
  const { fields, content, onFieldsChange, onContentChange } = props
  return (
    <>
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
      {props.renderAssistant?.({
        field: 'subtitle',
        modes: PROSE_MODES,
        hint: FIELD_COPY.subtitleAssist,
        currentText: content.subtitle,
        onApply: (subtitle) => {
          onContentChange({ subtitle })
        },
      })}
      <PeriodFields {...props} />
      <TextInput
        label={FIELD_COPY.whenText}
        placeholder={FIELD_COPY.whenTextHelp}
        value={content.whenText}
        onChange={(whenText) => {
          onContentChange({ whenText })
        }}
      />
      <TextInput
        label={FIELD_COPY.organization}
        value={fields.organization}
        onChange={(organization) => {
          onFieldsChange({ organization })
        }}
      />
      <VisibilityFields {...props} />
      <LinkFields {...props} />
      <Text type="supporting" size="xsm" color="secondary">
        {FIELD_COPY.nextNote}
      </Text>
    </>
  )
}
