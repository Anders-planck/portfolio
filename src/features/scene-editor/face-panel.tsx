import { Grid } from '@astryxdesign/core/Grid'
import { Link } from '@astryxdesign/core/Link'
import { NumberInput } from '@astryxdesign/core/NumberInput'
import { Selector } from '@astryxdesign/core/Selector'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'

import type { ProjectChoice } from '../../entities/project/project-choices-query-options'
import type { SceneFace } from '../../entities/scene/scene-draft'
import { CMS_HOME_MESSAGES } from '../../shared/i18n/cms-home-messages'
import { CmsBox } from '../../shared/ui/cms/cms-box'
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
      <HStack
        gap={3}
        align="center"
        className="border-border rounded-lg border px-3.5 py-2.25"
      >
        <HStack
          align="center"
          justify="center"
          aria-hidden
          className={`size-10 shrink-0 rounded-md border border-(--color-text-primary)/10 ${toFaceToneClasses(face.project)}`}
        >
          <Text type="body" size="xsm" weight="semibold" color="inherit">
            {face.number}
          </Text>
        </HStack>
        <VStack className="min-w-0 flex-1">
          <Text type="body" weight="semibold">
            {face.project === undefined
              ? COPY.faceColorFixed
              : COPY.faceColorFromProject}
          </Text>
          <Text type="body" size="xsm" color="secondary">
            {face.project?.title ?? COPY.noProject}
          </Text>
        </VStack>
        <Link href="/cms/tema" isStandalone>
          {COPY.changeInTheme}
        </Link>
      </HStack>
    </VStack>
  )
}

/** The face as the Block writes it. */
function FaceSample({ face, year }: { face: PreviewFace; year: number }) {
  return (
    <CmsBox>
      <Text type="body" size="xsm" color="secondary">
        {COPY.faceSample}
      </Text>
      <VStack
        justify="between"
        className={`h-55 w-full rounded-lg border border-(--color-text-primary)/12 p-4 ${toFaceToneClasses(face.project)}`}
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
          <Text type="body" size="2xl" weight="bold" color="inherit">
            {face.label}
          </Text>
          <Text type="body" size="xsm" color="inherit">
            {face.project?.title ?? ''}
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
  onFaceChange,
  onLabelChange,
}: {
  face: PreviewFace
  year: number
  projects: readonly ProjectChoice[]
  yearLimits: { min: number; max: number }
  onFaceChange: (edit: Partial<SceneFace>) => void
  onLabelChange: (label: string) => void
}) {
  return (
    <VStack gap={4}>
      <TextInput
        label={COPY.faceLabel}
        value={face.label}
        onChange={onLabelChange}
      />
      <Grid columns={2} gap={3}>
        <NumberInput
          label={COPY.faceYear}
          value={year}
          min={yearLimits.min}
          max={yearLimits.max}
          onChange={(next) => {
            onFaceChange({ year: next })
          }}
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
