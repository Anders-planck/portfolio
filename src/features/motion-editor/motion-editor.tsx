import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { VStack } from '@astryxdesign/core/Stack'
import { useState } from 'react'

import type {
  AppearanceLimits,
  MotionFields,
} from '../../entities/appearance/appearance-draft'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_MOTION_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { CmsList, CmsRow } from '../../shared/ui/cms/cms-list'
import { RowMark } from '../../shared/ui/row-mark'
import { StepPanel } from '../../shared/ui/step-panel'
import type { LabelHold } from './cursor-labels'
import { type DetailKey, toDetails } from './motion-details'
import { MotionDurations } from './motion-durations'
import { MotionKnobs } from './motion-knobs'

const COPY = CMS_MOTION_MESSAGES

interface MotionEditorProps {
  initialMotion: MotionFields
  limits: AppearanceLimits
  labelHold: LabelHold
  /** Publishing sends what is saved: a word held back is not. */
  isPublishable: boolean
  onPublish: () => Promise<boolean>
  onChange: (motion: MotionFields) => void
}

/**
 * Animazioni e cursore (boards Animazioni): the two Astryx knobs with the
 * durations they give, and our own details as rows, each opening its panel.
 * It owns the values being typed (LEN-05) and hands each change to `onChange`
 * with the whole motion, which the autosave saves. Reduced motion is the
 * reader's: it always wins, so it has no switch here.
 */
export function MotionEditor({
  initialMotion,
  limits,
  labelHold,
  isPublishable,
  onPublish,
  onChange,
}: MotionEditorProps) {
  const [motion, setMotion] = useState(initialMotion)
  const [openKey, setOpenKey] = useState<DetailKey | null>(null)
  const edit = (change: Partial<MotionFields>) => {
    const next = { ...motion, ...change }
    setMotion(next)
    onChange(next)
  }
  const details = toDetails({ motion, limits, edit }, labelHold)
  const openIndex = details.findIndex(({ key }) => key === openKey)
  const open = details[openIndex]
  // The sections go round: the first follows the last.
  const stepTo = (offset: number) => {
    const detail = details.at((openIndex + offset) % details.length)
    return detail === undefined
      ? undefined
      : {
          name: detail.short,
          open: () => {
            setOpenKey(detail.key)
          },
        }
  }

  return (
    <>
      <MotionKnobs motion={motion} limits={limits} edit={edit} />
      <VStack gap={3}>
        <Heading level={3} accessibilityLevel={2}>
          {COPY.durationsSection}
        </Heading>
        <MotionDurations motion={motion} />
      </VStack>
      <VStack gap={3}>
        <Heading level={3} accessibilityLevel={2}>
          {COPY.detailsSection}
        </Heading>
        <CmsList label={COPY.detailsSection}>
          {details.map((detail) => (
            <CmsRow
              key={detail.key}
              lead={
                <RowMark
                  mark={detail.mark}
                  tone="bg-muted text-primary border-transparent"
                />
              }
              title={detail.title}
              description={detail.summary}
              hasChevron
              isSelected={openKey === detail.key}
              onClick={() => {
                setOpenKey(detail.key)
              }}
            />
          ))}
        </CmsList>
      </VStack>
      {open !== undefined && (
        <StepPanel
          itemKey={open.key}
          title={open.title}
          description={open.subtitle}
          previous={stepTo(-1)}
          next={openIndex === details.length - 1 ? undefined : stepTo(1)}
          {...(openIndex === details.length - 1 && {
            last: (
              <Button
                size="lg"
                variant="primary"
                className="flex-1"
                label={CMS_MESSAGES.publish.action}
                isDisabled={!isPublishable}
                clickAction={async () => {
                  await onPublish()
                }}
              />
            ),
          })}
          hasPreviousIcon
          onClose={() => {
            setOpenKey(null)
          }}
        >
          {open.body}
        </StepPanel>
      )}
    </>
  )
}
