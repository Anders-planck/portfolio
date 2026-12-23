import { Selector } from '@astryxdesign/core/Selector'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'

import { PROJECT_COLOR_CLASSES } from '../../entities/project/project-color'
import {
  findChoice,
  PROJECT_COLOR_TOKENS,
} from '../../entities/project/project-options'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import { ColorChoice } from './color-choice'
import { toPreviewText } from './metric-text'
import type { ProjectTabProps } from './project-tab-props'

const FIELD_COPY = CMS_PROJECT_MESSAGES.fields

/** Astryx has no empty option value: this one stands for "as the slab". */
const SLAB_CHOICE = 'slab'
const TINTS = [...PROJECT_COLOR_TOKENS, 'neutral'] as const

const TINT_OPTIONS = [
  { value: SLAB_CHOICE, label: FIELD_COPY.tintFromSlab },
  ...TINTS.map((tint) => ({
    value: tint,
    label: CMS_PROJECT_MESSAGES.colors[tint],
  })),
]

/** The two characters that lead a slab. */
export function toSlabNumber(order: number): string {
  return String(order).padStart(2, '0')
}

/** How the slab reads in Lavori: number, year, line and proof. */
function SlabCard({ fields, content, metricChoices }: ProjectTabProps) {
  return (
    <VStack
      justify="between"
      role="img"
      aria-label={FIELD_COPY.slabPreview}
      className={`h-45 shrink-0 rounded-lg border border-black/10 p-4 ${PROJECT_COLOR_CLASSES[fields.colorToken]}`}
    >
      <HStack justify="between">
        {[toSlabNumber(fields.order), String(fields.startedOn.year)].map(
          (text, index) => (
            <Text
              key={index}
              type="supporting"
              weight="semibold"
              color="inherit"
            >
              {text}
            </Text>
          ),
        )}
      </HStack>
      <VStack>
        <Text
          type="large"
          weight="semibold"
          color="inherit"
          className="text-xl leading-tight"
        >
          {toPreviewText(content.line, metricChoices)}
        </Text>
        <Text type="supporting" size="xsm" color="inherit">
          {toPreviewText(content.proof, metricChoices)}
        </Text>
      </VStack>
    </VStack>
  )
}

/**
 * Lastra 3D: what the project's slab says (the line and the proof) and the
 * colour the project wears everywhere (`projects.colorToken`, the one place
 * it lives), with the slab as Lavori reads it.
 */
export function SlabFields(props: ProjectTabProps) {
  const { fields, content, onFieldsChange, onContentChange } = props
  return (
    <>
      <SlabCard {...props} />
      <ColorChoice
        label={FIELD_COPY.colorToken}
        value={fields.colorToken}
        onChange={(colorToken) => {
          onFieldsChange({ colorToken })
        }}
      />
      <TextInput
        label={FIELD_COPY.line}
        value={content.line}
        onChange={(line) => {
          onContentChange({ line })
        }}
      />
      <TextInput
        label={FIELD_COPY.proof}
        value={content.proof}
        onChange={(proof) => {
          onContentChange({ proof })
        }}
      />
      <Selector
        label={FIELD_COPY.tagColorToken}
        options={TINT_OPTIONS}
        value={fields.tagColorToken || SLAB_CHOICE}
        onChange={(value) => {
          onFieldsChange({ tagColorToken: findChoice(TINTS, value) ?? '' })
        }}
      />
    </>
  )
}
