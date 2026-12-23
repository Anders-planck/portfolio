import { Button } from '@astryxdesign/core/Button'
import { Center } from '@astryxdesign/core/Center'
import { CheckboxInput } from '@astryxdesign/core/CheckboxInput'
import { DateInput, type DateInputProps } from '@astryxdesign/core/DateInput'
import {
  DateTimeInput,
  type DateTimeInputProps,
} from '@astryxdesign/core/DateTimeInput'
import { FileInput } from '@astryxdesign/core/FileInput'
import { Grid } from '@astryxdesign/core/Grid'
import { MultiSelector } from '@astryxdesign/core/MultiSelector'
import { NumberInput } from '@astryxdesign/core/NumberInput'
import { RadioList, RadioListItem } from '@astryxdesign/core/RadioList'
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl'
import { Selector } from '@astryxdesign/core/Selector'
import { HStack } from '@astryxdesign/core/Stack'
import { Switch } from '@astryxdesign/core/Switch'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import { TextInput } from '@astryxdesign/core/TextInput'
import { Token } from '@astryxdesign/core/Token'
import { type ReactNode, useState } from 'react'

import { CMS_PARTS_MESSAGES as COPY } from '../../shared/i18n/cms-parts-messages'
import { CmsAiBox } from '../../shared/ui/cms/cms-box'
import { CmsIcon } from '../../shared/ui/cms/cms-icon'
import { CmsPageHeader } from '../../shared/ui/cms/cms-page-header'
import { type CmsSection, CmsSections } from '../../shared/ui/cms/cms-sections'
import { CmsToneIcon } from '../../shared/ui/cms/cms-tone-icon'
import { useIsPhoneCms } from '../../shared/ui/cms/use-cms-viewport'
import { ConfirmDialog } from '../../shared/ui/confirm-dialog'

const keep = () => undefined

// Built when the page shows: nothing at module level, so a build without the
// page carries none of its words.
function toSections(): CmsSection[] {
  const marks: Record<string, ReactNode> = {
    'Lastra 3D': (
      <Center className="bg-accent-bg text-on-accent size-10 rounded-md">
        <Text type="body" size="xsm" weight="semibold" color="inherit">
          03
        </Text>
      </Center>
    ),
    Controlli: <CmsToneIcon tone="warn" />,
  }

  const fields = (
    <>
      <TextInput
        label={COPY.fieldTitle}
        value={COPY.titleValue}
        onChange={keep}
      />
      <TextArea
        label={COPY.fieldSummary}
        value={COPY.summaryValue}
        rows={3}
        onChange={keep}
      />
      <CmsAiBox>
        <Text type="supporting" color="secondary" as="p">
          {COPY.assistantDetail}
        </Text>
        <Button
          icon={<CmsIcon name="assistant" />}
          label={COPY.rewrite}
          className="bg-surface"
        />
      </CmsAiBox>
    </>
  )

  return COPY.sections.map(([mark, title, summary, description]) => ({
    id: title,
    mark: marks[title] ?? mark,
    title,
    summary,
    description,
    hasDraftChange: title === 'Scheda',
    badge:
      title === 'Limiti e lezioni' ? (
        <Token color="yellow" label={COPY.empty} />
      ) : undefined,
    fields: title === 'Numeri' ? <NumberFields /> : fields,
  }))
}

/** A calendar and a tooltip, the layers that open over a panel. */
function NumberFields() {
  // Kept, so that a date chosen is drawn and can be cleared.
  const [date, setDate] = useState<DateInputProps['value']>()
  const [moment, setMoment] = useState<DateTimeInputProps['value']>()
  return (
    <>
      <DateInput label={COPY.fieldDate} value={date} onChange={setDate} />
      <Button label={COPY.refresh} tooltip={COPY.refreshHint} />
      <NumberInput label={COPY.fieldCount} value={3} onChange={keep} />
      <TextInput
        label={COPY.fieldHelped}
        description={COPY.help}
        value=""
        onChange={keep}
      />
      <DateTimeInput
        label={COPY.fieldMoment}
        value={moment}
        onChange={setMoment}
      />
      <CheckboxInput label={COPY.boxEmpty} value={false} onChange={keep} />
      <CheckboxInput label={COPY.boxChecked} value onChange={keep} />
      <CheckboxInput
        label={COPY.boxSome}
        value="indeterminate"
        onChange={keep}
      />
      <Selector
        label={COPY.fieldSource}
        options={[...COPY.sources]}
        value={COPY.sources[0]}
        onChange={keep}
      />
      <Selector
        label={COPY.fieldMissing}
        options={[...COPY.sources]}
        status={{ type: 'error', message: COPY.missing }}
        onChange={keep}
      />
      <MultiSelector
        label={COPY.fieldSources}
        options={[...COPY.sources]}
        value={[]}
        onChange={keep}
      />
      <FileInput label={COPY.fieldFile} value={null} onChange={keep} />
      <RadioList
        label={COPY.fieldChoice}
        value={COPY.sources[0]}
        onChange={keep}
      >
        {COPY.sources.map((source) => (
          <RadioListItem key={source} value={source} label={source} />
        ))}
      </RadioList>
    </>
  )
}

/** The controls the theme dresses, as the boards draw their native ones. */
function Controls() {
  const [isOff, setIsOff] = useState(false)
  return (
    <HStack gap={4} align="center" wrap="wrap">
      <CheckboxInput
        label={COPY.checkbox}
        isLabelHidden
        value={false}
        onChange={keep}
      />
      <Switch label={COPY.switchOn} value onChange={keep} />
      <Switch label={COPY.switchOff} value={isOff} onChange={setIsOff} />
      <SegmentedControl label={COPY.locale} value="IT" onChange={keep}>
        {COPY.locales.map((code) => (
          <SegmentedControlItem key={code} value={code} label={code} />
        ))}
      </SegmentedControl>
      <Marks />
    </HStack>
  )
}

/** Every state of the box and the radio, against the browser's own. */
function Marks() {
  const [first, second] = COPY.choices
  return (
    <>
      {[
        { label: COPY.boxOn, value: true, isDisabled: false },
        { label: COPY.boxOff, value: false, isDisabled: true },
        { label: COPY.boxOffOn, value: true, isDisabled: true },
      ].map((box) => (
        <CheckboxInput key={box.label} {...box} isLabelHidden onChange={keep} />
      ))}
      {[
        { label: COPY.choiceOn, isDisabled: false },
        { label: COPY.choicesOff, isDisabled: true },
      ].map((group) => (
        <RadioList
          key={group.label}
          {...group}
          isLabelHidden
          value={first}
          onChange={keep}
        >
          <RadioListItem value={first} label={`${group.label}: ${first}`} />
          <RadioListItem value={second} label={`${group.label}: ${second}`} />
        </RadioList>
      ))}
    </>
  )
}

/** The reference page of the panel, the section rows and the confirmation. */
export function CmsPartsPage() {
  const isPhone = useIsPhoneCms()
  const [openId, setOpenId] = useState<string | null>(null)
  const [isConfirming, setIsConfirming] = useState(false)
  const close = () => {
    setIsConfirming(false)
  }
  return (
    <>
      <CmsPageHeader title={COPY.title} description={COPY.description} />
      <Controls />
      <Grid
        gap={4}
        align="start"
        className={isPhone ? 'grid-cols-1' : 'grid-cols-(--cms-editor-columns)'}
      >
        <CmsSections
          label={COPY.label}
          sections={toSections()}
          openId={openId}
          onOpenChange={setOpenId}
        />
        <Button
          label={COPY.openDialog}
          onClick={() => {
            setIsConfirming(true)
          }}
        />
      </Grid>
      {isConfirming && (
        <ConfirmDialog
          title={COPY.confirm.title}
          description={COPY.confirm.description}
          confirmLabel={COPY.confirm.action}
          cancelLabel={COPY.confirm.cancel}
          isDestructive
          onConfirm={() => Promise.resolve()}
          onClose={close}
        />
      )}
    </>
  )
}
