import { FormLayout } from '@astryxdesign/core/FormLayout'
import { Heading } from '@astryxdesign/core/Heading'
import { NumberInput } from '@astryxdesign/core/NumberInput'
import { Section } from '@astryxdesign/core/Section'
import { Selector } from '@astryxdesign/core/Selector'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { useId } from 'react'

import { toFaceNumber } from '../../entities/block/to-face-number'
import type { ProjectChoice } from '../../entities/project/project-choices-query-options'
import type { SceneFace } from '../../entities/scene/scene-draft'
import { CMS_HOME_MESSAGES } from '../../shared/i18n/cms-home-messages'

const SCENE_COPY = CMS_HOME_MESSAGES.scene
/** The Selector's value for "no project": project keys are kebab case. */
const NO_PROJECT = ''

/**
 * The four faces of the Block: the label in the locale on screen, the year
 * and the project each stands for. A face wears its project's colour, which
 * is set on the project (one source of truth), so here it is only shown.
 */
export function SceneFacesEditor({
  faces,
  labels,
  projects,
  yearLimits,
  onFaceChange,
  onLabelChange,
}: {
  faces: readonly SceneFace[]
  yearLimits: { min: number; max: number }
  labels: Readonly<Record<string, string>>
  projects: readonly ProjectChoice[]
  onFaceChange: (faceKey: string, edit: Partial<SceneFace>) => void
  onLabelChange: (faceKey: string, label: string) => void
}) {
  const options = [
    { value: NO_PROJECT, label: SCENE_COPY.noProject },
    ...projects.map((project) => ({
      value: project.key,
      label: project.title,
    })),
  ]
  return (
    <Section>
      <FormLayout>
        <Heading level={2}>{SCENE_COPY.facesSection}</Heading>
        <Text type="supporting">{SCENE_COPY.colorsNote}</Text>
        {faces.map((face, faceIndex) => (
          <FaceFields
            key={face.key}
            heading={SCENE_COPY.faceHeading(toFaceNumber(faceIndex))}
            face={face}
            label={labels[face.key] ?? ''}
            project={projects.find((entry) => entry.key === face.projectKey)}
            options={options}
            yearLimits={yearLimits}
            onFaceChange={onFaceChange}
            onLabelChange={onLabelChange}
          />
        ))}
      </FormLayout>
    </Section>
  )
}

function FaceFields({
  heading,
  face,
  label,
  project,
  options,
  yearLimits,
  onFaceChange,
  onLabelChange,
}: {
  heading: string
  yearLimits: { min: number; max: number }
  face: SceneFace
  label: string
  project: ProjectChoice | undefined
  options: { value: string; label: string }[]
  onFaceChange: (faceKey: string, edit: Partial<SceneFace>) => void
  onLabelChange: (faceKey: string, label: string) => void
}) {
  const headingId = useId()
  return (
    <Stack as="section" aria-labelledby={headingId}>
      <FormLayout>
        <Heading level={3} id={headingId}>
          {heading}
        </Heading>
        <TextInput
          label={SCENE_COPY.faceLabel}
          value={label}
          onChange={(label) => {
            onLabelChange(face.key, label)
          }}
        />
        <NumberInput
          label={SCENE_COPY.faceYear}
          value={face.year}
          min={yearLimits.min}
          max={yearLimits.max}
          onChange={(year) => {
            onFaceChange(face.key, { year })
          }}
        />
        <Selector
          label={SCENE_COPY.faceProject}
          value={face.projectKey ?? NO_PROJECT}
          options={options}
          onChange={(value) => {
            onFaceChange(face.key, {
              projectKey: value === NO_PROJECT ? null : value,
            })
          }}
        />
        {project !== undefined && (
          <Text type="supporting">
            {SCENE_COPY.faceColor(SCENE_COPY.colorNames[project.colorToken])}
          </Text>
        )}
      </FormLayout>
    </Stack>
  )
}
