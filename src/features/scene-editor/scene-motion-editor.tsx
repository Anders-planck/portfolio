import { FormLayout } from '@astryxdesign/core/FormLayout'
import { Heading } from '@astryxdesign/core/Heading'
import { NumberInput } from '@astryxdesign/core/NumberInput'
import { Section } from '@astryxdesign/core/Section'
import { HStack } from '@astryxdesign/core/Stack'

import type { ChapterMotion } from '../../entities/scene/scene-draft'
import { CMS_HOME_MESSAGES } from '../../shared/i18n/cms-home-messages'

const SCENE_COPY = CMS_HOME_MESSAGES.scene

/**
 * How the Block moves in each chapter of the page: how far it turns while
 * the chapter scrolls by, and its size there. One row per chapter, named as
 * in Pagine e capitoli; `motions` are in chapter order.
 */
export function SceneMotionEditor({
  motions,
  chapterNames,
  limits,
  onMotionChange,
}: {
  motions: readonly ChapterMotion[]
  limits: {
    turnDeg: { min: number; max: number; step: number }
    scale: { min: number; max: number; step: number }
  }
  chapterNames: Readonly<Record<string, string>>
  onMotionChange: (chapterKey: string, edit: Partial<ChapterMotion>) => void
}) {
  return (
    <Section>
      <FormLayout>
        <Heading level={2}>{SCENE_COPY.motionSection}</Heading>
        {motions.map((motion) => {
          const name = chapterNames[motion.chapterKey] ?? motion.chapterKey
          return (
            <HStack key={motion.chapterKey} gap={4} align="end">
              <NumberInput
                label={SCENE_COPY.motionTurn(name)}
                value={motion.turnDeg}
                min={limits.turnDeg.min}
                max={limits.turnDeg.max}
                step={limits.turnDeg.step}
                onChange={(turnDeg) => {
                  onMotionChange(motion.chapterKey, { turnDeg })
                }}
              />
              <NumberInput
                label={SCENE_COPY.motionScale(name)}
                value={motion.scale}
                min={limits.scale.min}
                max={limits.scale.max}
                step={limits.scale.step}
                onChange={(scale) => {
                  onMotionChange(motion.chapterKey, { scale })
                }}
              />
            </HStack>
          )
        })}
      </FormLayout>
    </Section>
  )
}
