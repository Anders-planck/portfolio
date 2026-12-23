import { Heading } from '@astryxdesign/core/Heading'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import { PROJECT_COLOR_CLASSES } from '../../entities/project/project-color'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import { toPreviewText } from './metric-text'
import type { ProjectTabProps } from './project-tab-props'

const EDITOR_COPY = CMS_PROJECT_MESSAGES.editor
const PREVIEW_COPY = EDITOR_COPY.preview

const FACE =
  'absolute inset-0 justify-between rounded-md border border-border p-3 backface-hidden translate-z-14.75'

/**
 * The faces of the project page's Block: the first wears the project's colour,
 * the third the accent (teal when the project is the accent).
 */
function BlockSketch({
  colorToken,
}: Pick<ProjectTabProps['fields'], 'colorToken'>) {
  const colors = [
    colorToken,
    'surface',
    colorToken === 'accent' ? 'teal' : 'accent',
    'yellow',
  ] as const
  const turns = ['rotate-y-0', 'rotate-y-90', 'rotate-y-180', 'rotate-y-270']
  return (
    <HStack
      justify="center"
      align="center"
      role="img"
      aria-label={PREVIEW_COPY.block}
      className="perspective-distant py-7.5"
    >
      <VStack className="relative h-43 w-29.5 -rotate-x-12 -rotate-y-38 transform-3d">
        {PREVIEW_COPY.faces.map((face, index) => (
          <VStack
            key={face}
            className={`absolute inset-0 transform-3d ${turns[index] ?? ''}`}
          >
            <VStack
              className={`${FACE} ${PROJECT_COLOR_CLASSES[colors[index] ?? 'surface']}`}
            >
              <Text type="supporting" weight="semibold" color="inherit">
                {`0${String(index + 1)}`}
              </Text>
              <Text type="body" weight="semibold" color="inherit">
                {face}
              </Text>
            </VStack>
          </VStack>
        ))}
        <VStack className="absolute inset-x-0 top-6.75 h-29.5 transform-3d rotate-x-90">
          <VStack className="bg-gray-subtle border-border size-full translate-z-21.5 rounded-md border">
            {null}
          </VStack>
        </VStack>
      </VStack>
    </HStack>
  )
}

/** A sketch of the project page with the first chapter, from the draft. */
export function ProjectPreview({
  fields,
  content,
  metricChoices,
}: ProjectTabProps) {
  const title = content.title === '' ? EDITOR_COPY.untitled : content.title
  return (
    <VStack as="section" gap={3} className="bg-muted rounded-lg p-4">
      <Heading level={3} accessibilityLevel={2}>
        {PREVIEW_COPY.title}
      </Heading>
      <VStack
        gap={2}
        className="bg-surface/40 border-border rounded-lg border p-4"
      >
        <Text type="supporting" size="xsm" color="secondary">
          {`${PREVIEW_COPY.works} / `}
          <Text type="supporting" size="xsm" weight="bold">
            {title}
          </Text>
        </Text>
        <BlockSketch colorToken={fields.colorToken} />
        <Text type="supporting" size="xsm" color="secondary">
          {PREVIEW_COPY.chapter}
        </Text>
        <Text type="large" weight="semibold" className="text-xl leading-tight">
          {toPreviewText(content.problemTitle, metricChoices)}
        </Text>
        <Text type="body" color="secondary" className="leading-normal">
          {toPreviewText(content.problem, metricChoices)}
        </Text>
      </VStack>
    </VStack>
  )
}
