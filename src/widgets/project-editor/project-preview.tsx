import { Heading } from '@astryxdesign/core/Heading'
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { useState } from 'react'

import { PROJECT_COLOR_CLASSES } from '../../entities/project/project-color'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import { toPreviewText } from './metric-text'
import type { ProjectTabProps } from './project-tab-props'

const EDITOR_COPY = CMS_PROJECT_MESSAGES.editor
const PREVIEW_COPY = EDITOR_COPY.preview

const FACE =
  'absolute inset-0 justify-between rounded-sm border border-rim-face p-3 backface-hidden translate-z-14.75'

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
      className="perspective-preview py-7.5"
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
              <Text
                type="supporting"
                weight="semibold"
                color="inherit"
                className="text-face-mark"
              >
                {`0${String(index + 1)}`}
              </Text>
              <Text
                type="body"
                weight="semibold"
                color="inherit"
                className="leading-slab-title"
              >
                {face}
              </Text>
            </VStack>
          </VStack>
        ))}
        <VStack className="absolute inset-x-0 top-6.75 h-29.5 transform-3d rotate-x-90">
          <VStack className="bg-gray-subtle size-full translate-z-21.5 rounded-sm border border-rim-faint">
            {null}
          </VStack>
        </VStack>
      </VStack>
    </HStack>
  )
}

/**
 * On a phone the project page has no Block: the project's slab stands for it,
 * with its number, year, line and proof.
 */
function PhoneCover({ fields, content, metricChoices }: ProjectTabProps) {
  return (
    <VStack
      justify="between"
      role="img"
      aria-label={PREVIEW_COPY.cover}
      className={`border-border h-52 rounded-lg border p-4 ${PROJECT_COLOR_CLASSES[fields.colorToken]}`}
    >
      <HStack justify="between">
        {[
          String(fields.order).padStart(2, '0'),
          String(fields.startedOn.year),
        ].map((text, index) => (
          <Text key={index} type="code" size="xsm" color="inherit">
            {text}
          </Text>
        ))}
      </HStack>
      <VStack gap={1}>
        <Text
          type="large"
          weight="bold"
          color="inherit"
          className="text-slab-preview leading-slab-title"
        >
          {toPreviewText(content.line, metricChoices)}
        </Text>
        <Text type="code" size="xsm" color="inherit">
          {toPreviewText(content.proof, metricChoices)}
        </Text>
      </VStack>
    </VStack>
  )
}

/**
 * A sketch of the project page with the first chapter, from the draft, as a
 * computer or a phone shows it.
 */
export function ProjectPreview(props: ProjectTabProps) {
  const { fields, content, metricChoices } = props
  const [isPhoneFormat, setIsPhoneFormat] = useState(false)
  const title = content.title === '' ? EDITOR_COPY.untitled : content.title
  return (
    <VStack as="section" gap={3} className="bg-muted rounded-lg p-4">
      <HStack justify="between" align="center" gap={3}>
        <Heading level={3} accessibilityLevel={2}>
          {PREVIEW_COPY.title}
        </Heading>
        <SegmentedControl
          label={PREVIEW_COPY.format}
          value={isPhoneFormat ? 'phone' : 'desktop'}
          onChange={(value) => {
            setIsPhoneFormat(value === 'phone')
          }}
        >
          <SegmentedControlItem value="desktop" label={PREVIEW_COPY.desktop} />
          <SegmentedControlItem value="phone" label={PREVIEW_COPY.phone} />
        </SegmentedControl>
      </HStack>
      <VStack
        gap={2}
        className={`bg-surface/40 border-border rounded-lg border p-4 ${isPhoneFormat ? 'w-72 max-w-full self-center' : ''}`}
      >
        {isPhoneFormat ? (
          <PhoneCover {...props} />
        ) : (
          <>
            <Text type="supporting" size="xsm" color="secondary">
              {`${PREVIEW_COPY.works} / `}
              <Text type="supporting" size="xsm" weight="bold" color="primary">
                {title}
              </Text>
            </Text>
            <BlockSketch colorToken={fields.colorToken} />
          </>
        )}
        <Text type="supporting" size="xsm" color="secondary">
          {PREVIEW_COPY.chapter}
        </Text>
        {content.problemTitle.trim() === '' ? (
          <Text
            type="large"
            weight="semibold"
            color="inherit"
            className="text-slab-preview leading-layer text-(--cms-faint-color)"
          >
            {PREVIEW_COPY.problemTitleMissing}
          </Text>
        ) : (
          <Text
            type="large"
            weight="semibold"
            className="text-slab-preview leading-layer"
          >
            {toPreviewText(content.problemTitle, metricChoices)}
          </Text>
        )}
        <Text type="body" color="secondary" className="leading-normal">
          {toPreviewText(content.problem, metricChoices)}
        </Text>
      </VStack>
    </VStack>
  )
}
