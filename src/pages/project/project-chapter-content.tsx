import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import { usePlainText } from '../../entities/metric/use-plain-text'
import { PROJECT_TINT_CLASSES } from '../../entities/project/project-color'
import type { ReadyProject } from '../../entities/project/project-query-options'
import {
  CHAPTER_FADE_CLASSES,
  toUpClasses,
} from '../../widgets/stage/chapter-entrance'
import type { ProjectPageCopy } from './project-page-copy'

/** The chapter copy of a project page under each chapter's heading. */

export function ProblemContent({ project }: { project: ReadyProject }) {
  const toText = usePlainText()
  const problem = toText(project.problem)
  return problem === '' ? null : (
    <Text
      as="p"
      size="lg"
      color="secondary"
      display="block"
      className={`mt-5 ${CHAPTER_FADE_CLASSES}`}
    >
      {problem}
    </Text>
  )
}

/** The arrow before every step but the first: the flow runs down. */
const STEP_ARROW = '↓'

/** The box of one step: accent when emphasised, the last one may be tinted. */
function toStepClasses(project: ReadyProject, stepIndex: number) {
  if (project.architecture[stepIndex]?.isEmphasis === true) {
    return PROJECT_TINT_CLASSES.accent
  }
  const isLast = stepIndex === project.architecture.length - 1
  return isLast && project.lastStepColorToken !== ''
    ? PROJECT_TINT_CLASSES[project.lastStepColorToken]
    : PROJECT_TINT_CLASSES.surface
}

export function ArchitectureContent({ project }: { project: ReadyProject }) {
  const toText = usePlainText()
  const note = toText(project.architectureNote)
  return (
    <Stack gap={0} className="mt-5">
      <Stack as="ol" gap={2} className="list-none p-0">
        {project.architecture.map((step, stepIndex) => (
          <Stack
            as="li"
            key={`${toText(step.title)}#${String(stepIndex)}`}
            direction="horizontal"
            align="center"
            gap={3}
            className={toUpClasses('architecture', stepIndex)}
          >
            <Text
              color="secondary"
              justify="center"
              aria-hidden="true"
              className="w-6"
            >
              {stepIndex === 0 ? '' : STEP_ARROW}
            </Text>
            <Stack
              className={`block flex-1 rounded-md px-4 py-3 ${toStepClasses(project, stepIndex)}`}
            >
              <Text weight="bold" color="inherit">
                {toText(step.title)}
              </Text>{' '}
              <Text size="sm" color="inherit">
                {toText(step.detail)}
              </Text>
            </Stack>
          </Stack>
        ))}
      </Stack>
      {note !== '' && (
        <Text
          as="p"
          size="sm"
          color="secondary"
          display="block"
          className={`mt-4 ${CHAPTER_FADE_CLASSES}`}
        >
          {note}
        </Text>
      )}
    </Stack>
  )
}

/** A white card of the AI chapter: where it is, then what it does there. */
function AiCard({
  title,
  text,
  entryIndex,
}: {
  title: string
  text: string
  entryIndex: number
}) {
  return (
    <Stack
      gap={0}
      padding={5}
      className={`rounded-lg bg-surface ${toUpClasses('cards', entryIndex)}`}
    >
      <Text as="h3" weight="bold" display="block">
        {title}
      </Text>
      <Text color="secondary" display="block">
        {text}
      </Text>
    </Stack>
  )
}

export function AiContent({
  project,
  copy,
}: {
  project: ReadyProject
  copy: ProjectPageCopy
}) {
  const toText = usePlainText()
  const product =
    project.aiProduct === null
      ? copy.aiProductReserved
      : toText(project.aiProduct)
  return (
    <Stack gap={3} className="mt-5">
      <AiCard title={copy.aiInProduct} text={product} entryIndex={0} />
      <AiCard
        title={copy.aiInDevelopment}
        text={toText(project.aiDev)}
        entryIndex={1}
      />
    </Stack>
  )
}

export function LimitsContent({
  project,
  copy,
}: {
  project: ReadyProject
  copy: ProjectPageCopy
}) {
  const toText = usePlainText()
  const learned = toText(project.learned)
  return (
    <Stack gap={4} className="mt-5">
      <Stack
        as="ul"
        gap={2}
        className={`list-disc rounded-lg bg-yellow-subtle py-5 pr-5 pl-8 text-yellow-vivid ${toUpClasses('cards', 0)}`}
      >
        {project.limits.map((limit, limitIndex) => (
          <Stack
            as="li"
            key={`${toText(limit)}#${String(limitIndex)}`}
            className="list-item"
          >
            <Text color="inherit">{toText(limit)}</Text>
          </Stack>
        ))}
      </Stack>
      {learned !== '' && (
        <Stack gap={0} className={toUpClasses('cards', 1)}>
          <Text as="h3" weight="bold" display="block">
            {copy.learned}
          </Text>
          <Text color="secondary" display="block">
            {learned}
          </Text>
        </Stack>
      )}
    </Stack>
  )
}
