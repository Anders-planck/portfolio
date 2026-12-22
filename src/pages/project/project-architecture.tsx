import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import { usePlainText } from '../../entities/metric/use-plain-text'
import type { ReadyProject } from '../../entities/project/project-query-options'
import { type BlockLayers, LayerStack } from '../../features/block/layer-stack'
import {
  CHAPTER_FADE_CLASSES,
  toUpClasses,
} from '../../widgets/stage/chapter-entrance'
import { toStepTintClasses } from './step-tint'

/**
 * The architecture as a list, from the entry point down. Pointing at or
 * focusing a row brings its layer of the opened Block forward, and the other
 * way round; the list says everything without the Block.
 */
export function ArchitectureContent({
  project,
  activeIndex,
  onPoint,
  layers,
}: {
  /** The still stack of the linear layout: apart, and not moving. */
  layers?: BlockLayers
  project: ReadyProject
  /** The row whose layer is pointed at. */
  activeIndex: number | undefined
  onPoint: (stepIndex: number | undefined) => void
}) {
  const toText = usePlainText()
  const note = toText(project.architectureNote)
  return (
    <Stack gap={0} className="mt-6">
      {layers !== undefined && (
        <Stack
          aria-hidden="true"
          className="h-96 items-center justify-center overflow-hidden perspective-distant immersive:hidden"
        >
          <LayerStack layers={layers} />
        </Stack>
      )}
      <Stack
        as="ol"
        gap={0}
        className={`list-none rounded-lg bg-surface p-2 ${toUpClasses('cards', 0)}`}
      >
        {project.architecture.map((step, stepIndex) => (
          <Stack
            as="li"
            key={`${toText(step.title)}#${String(stepIndex)}`}
            direction="horizontal"
            align="center"
            gap={4}
            tabIndex={0}
            onMouseEnter={() => {
              onPoint(stepIndex)
            }}
            onMouseLeave={() => {
              onPoint(undefined)
            }}
            onFocus={() => {
              onPoint(stepIndex)
            }}
            onBlur={() => {
              onPoint(undefined)
            }}
            data-active={activeIndex === stepIndex}
            className="rounded-md p-4 transition-colors duration-(--duration-fast) ease-(--ease-move) focus-visible:outline-2 focus-visible:outline-primary data-[active=true]:bg-neutral"
          >
            <Stack
              aria-hidden="true"
              className={`size-5 shrink-0 rounded border border-border-strong ${toStepTintClasses(project, stepIndex)}`}
            >
              {null}
            </Stack>
            <Stack gap={0} className="min-w-0 flex-1">
              <Text
                size="lg"
                weight="bold"
                display="block"
                className="leading-row-title"
              >
                {toText(step.title)}
              </Text>
              <Text color="secondary" display="block">
                {toText(step.detail)}
              </Text>
            </Stack>
          </Stack>
        ))}
      </Stack>
      {note !== '' && (
        <Text
          as="p"
          color="secondary"
          display="block"
          className={`mt-5 ${CHAPTER_FADE_CLASSES}`}
        >
          {note}
        </Text>
      )}
    </Stack>
  )
}
