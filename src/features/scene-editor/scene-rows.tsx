import { Center } from '@astryxdesign/core/Center'
import { Heading } from '@astryxdesign/core/Heading'
import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import type { SceneFields } from '../../entities/scene/scene-draft'
import { CMS_HOME_MESSAGES } from '../../shared/i18n/cms-home-messages'
import { CmsList, CmsRow } from '../../shared/ui/cms/cms-list'
import { type PreviewFace, toFaceToneClasses } from './face-tone'

const COPY = CMS_HOME_MESSAGES.scene

/** The behaviour rows, by the panel each one opens. */
export interface BehaviourRow {
  key: string
  mark: string
  title: string
  description: string
}

function RowMark({ mark, tone }: { mark: string; tone: string }) {
  return (
    <Center aria-hidden className={`size-10 rounded-md border ${tone}`}>
      <Text type="body" size="xsm" weight="semibold" color="inherit">
        {mark}
      </Text>
    </Center>
  )
}

/** What the behaviour rows say about the values as they are. */
export function toBehaviourRows(
  fields: SceneFields,
  chapterCount: number,
): BehaviourRow[] {
  return [
    {
      key: 'motion',
      mark: '↻',
      title: COPY.motionSection,
      description: COPY.chapterCount(chapterCount),
    },
    {
      key: 'measures',
      mark: '↔',
      title: COPY.measuresSection,
      description: COPY.measuresSummary(
        COPY.sizes[fields.size],
        COPY.perspectives[fields.perspective],
      ),
    },
    {
      key: 'interaction',
      mark: '✥',
      title: COPY.interactionSection,
      description: COPY.interactionSummary(
        fields.drag.isEnabled,
        fields.pointerFollow.isEnabled,
      ),
    },
  ]
}

/** The four faces of the Block, then how it behaves; a row opens its panel. */
export function SceneRows({
  faces,
  behaviours,
  openKey,
  onOpen,
}: {
  faces: readonly PreviewFace[]
  behaviours: readonly BehaviourRow[]
  openKey: string | null
  onOpen: (panelKey: string) => void
}) {
  return (
    <VStack gap={4}>
      <VStack gap={3}>
        <Heading level={3} accessibilityLevel={2}>
          {COPY.facesSection}
        </Heading>
        <CmsList label={COPY.facesSection}>
          {faces.map((face) => (
            <CmsRow
              key={face.key}
              lead={
                <RowMark
                  mark={face.number}
                  tone={`border-(--color-text-primary)/10 ${toFaceToneClasses(face.project)}`}
                />
              }
              title={face.label || COPY.faceUnnamed(face.number)}
              description={face.project?.title ?? COPY.noProject}
              hasChevron
              isSelected={openKey === face.key}
              onClick={() => {
                onOpen(face.key)
              }}
            />
          ))}
        </CmsList>
      </VStack>
      <VStack gap={3} className="pt-0.5">
        <Heading level={3} accessibilityLevel={2}>
          {COPY.behaviourSection}
        </Heading>
        <CmsList label={COPY.behaviourSection}>
          {behaviours.map((row) => (
            <CmsRow
              key={row.key}
              lead={
                <RowMark
                  mark={row.mark}
                  tone="bg-muted text-primary border-transparent"
                />
              }
              title={row.title}
              description={row.description}
              hasChevron
              isSelected={openKey === row.key}
              onClick={() => {
                onOpen(row.key)
              }}
            />
          ))}
        </CmsList>
      </VStack>
    </VStack>
  )
}
