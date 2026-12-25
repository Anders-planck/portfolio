import { Button } from '@astryxdesign/core/Button'
import { Center } from '@astryxdesign/core/Center'
import { Grid } from '@astryxdesign/core/Grid'
import { NumberInput } from '@astryxdesign/core/NumberInput'
import { Selector } from '@astryxdesign/core/Selector'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { useEffect, useEffectEvent, useState } from 'react'

import type { ProjectChoice } from '../../entities/project/project-choices-query-options'
import {
  isFaceLabelTooLong,
  isFaceYearOutOfRange,
  type SceneFace,
} from '../../entities/scene/scene-draft'
import { CMS_HOME_MESSAGES } from '../../shared/i18n/cms-home-messages'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CmsBox } from '../../shared/ui/cms/cms-box'
import { CmsList, CmsRow } from '../../shared/ui/cms/cms-list'
import { FieldHint } from '../../shared/ui/field-hint'
import { type PreviewFace, toFaceToneClasses } from './face-tone'

const COPY = CMS_HOME_MESSAGES.scene
/** The Selector's value for "no project": project keys are kebab case. */
const NO_PROJECT = ''

/** The project's colour on the face, and where to change it. */
function FaceColor({ face }: { face: PreviewFace }) {
  return (
    <VStack gap={1.5}>
      <Text type="body" size="sm" weight="semibold">
        {COPY.faceColor}
      </Text>
      <CmsList label={COPY.faceColor}>
        <CmsRow
          lead={
            <Center
              aria-hidden
              className={`size-10 rounded-md border border-(--color-text-primary)/10 ${toFaceToneClasses(face.project)}`}
            >
              <Text type="body" size="xsm" weight="semibold" color="inherit">
                {face.number}
              </Text>
            </Center>
          }
          title={
            face.project === undefined
              ? COPY.faceColorFixed
              : COPY.faceColorFromProject(
                  COPY.colorNames[face.project.colorToken],
                )
          }
          description={
            <Text type="body" size="xsm" color="secondary" display="block">
              {face.project?.title ?? COPY.noProject}
            </Text>
          }
          end={<Button label={COPY.changeInTheme} size="sm" href="/cms/tema" />}
        />
      </CmsList>
      <Text type="body" size="xsm" color="secondary" as="p">
        {COPY.colorsNote}
      </Text>
    </VStack>
  )
}

/** The face as the Block writes it. */
function FaceSample({ face, year }: { face: PreviewFace; year: number }) {
  return (
    <CmsBox>
      <Text type="body" size="xsm" color="secondary" display="block">
        {COPY.faceSample}
      </Text>
      <VStack
        justify="between"
        className={`mt-0.5 h-55 w-full rounded-(--radius-container) border border-(--color-text-primary)/10 p-4 ${toFaceToneClasses(face.project)}`}
      >
        <HStack justify="between">
          <Text type="body" size="xsm" weight="semibold" color="inherit">
            {face.number}
          </Text>
          <Text type="body" size="xsm" weight="semibold" color="inherit">
            {year}
          </Text>
        </HStack>
        <VStack>
          <Text
            type="body"
            weight="semibold"
            color="inherit"
            className="text-slab-preview leading-layer"
          >
            {face.label}
          </Text>
          {/* A small line in the body's line box, as the boards set it. */}
          <Text type="body" color="inherit" display="block">
            <Text type="body" size="xsm" color="inherit">
              {face.project?.title ?? ''}
            </Text>
          </Text>
        </VStack>
      </VStack>
    </CmsBox>
  )
}

/**
 * One face: its label in the locale on screen, its year and its project. Its
 * colour is the project's, set in Tema, so here it is only shown.
 */
export function FacePanel({
  face,
  year,
  projects,
  yearLimits,
  labelMaxLength,
  onYearErrorChange,
  onFaceChange,
  onLabelChange,
}: {
  face: PreviewFace
  year: number
  projects: readonly ProjectChoice[]
  yearLimits: { min: number; max: number }
  /** Longer than this, the label is not saved. */
  labelMaxLength: number
  /** Whether what is typed as the year cannot be saved. */
  onYearErrorChange: (isInError: boolean) => void
  onFaceChange: (edit: Partial<SceneFace>) => void
  onLabelChange: (label: string) => void
}) {
  const [isYearInError, setYearInError] = useState(false)
  const reportYearError = useEffectEvent(onYearErrorChange)
  useEffect(() => {
    reportYearError(isYearInError)
    // A panel that closes drops what was typed with it.
    return () => {
      reportYearError(false)
    }
  }, [isYearInError])
  const isLabelTooLong = isFaceLabelTooLong(face.label, labelMaxLength)
  // No min and max on the field: it would clamp the year, not mark it.
  const isYearShownInError =
    isYearInError || isFaceYearOutOfRange(year, yearLimits)

  return (
    <VStack gap={4} className="gap-4.5">
      <FieldHint
        hint={(isLabelTooLong
          ? CMS_MESSAGES.field.overLimit
          : COPY.faceLabelCount)(face.label.length, labelMaxLength)}
        isError={isLabelTooLong}
      >
        {(hintId) => (
          <TextInput
            label={COPY.faceLabel}
            value={face.label}
            aria-describedby={hintId}
            // Invalid, and red: the message is the hint under it.
            {...(isLabelTooLong && { status: { type: 'error' } })}
            onChange={onLabelChange}
          />
        )}
      </FieldHint>
      <Grid columns={2} gap={3}>
        <NumberInput
          label={COPY.faceYear}
          value={year}
          onChange={(next) => {
            onFaceChange({ year: next })
          }}
          onEntryErrorChange={(error) => {
            setYearInError(error !== null)
          }}
          {...(isYearShownInError && {
            status: {
              type: 'error' as const,
              message: COPY.faceYearError(yearLimits.min, yearLimits.max),
            },
          })}
        />
        <Selector
          label={COPY.faceProject}
          value={face.project?.key ?? NO_PROJECT}
          options={[
            ...projects.map((project) => ({
              value: project.key,
              label: project.title,
            })),
            { value: NO_PROJECT, label: COPY.noProject },
          ]}
          onChange={(value) => {
            onFaceChange({
              projectKey: value === NO_PROJECT ? null : value,
            })
          }}
        />
      </Grid>
      <FaceColor face={face} />
      <FaceSample face={face} year={year} />
    </VStack>
  )
}
