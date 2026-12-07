import { FormLayout } from '@astryxdesign/core/FormLayout'
import { Heading } from '@astryxdesign/core/Heading'
import { Section } from '@astryxdesign/core/Section'
import { Selector } from '@astryxdesign/core/Selector'
import { VStack } from '@astryxdesign/core/Stack'
import { TextArea } from '@astryxdesign/core/TextArea'
import { TextInput } from '@astryxdesign/core/TextInput'

import {
  findChoice,
  PROJECT_COLOR_TOKENS,
} from '../../entities/project/project-options'
import { Slab } from '../../features/slab/slab'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import type { ProjectTabProps } from './project-tab-props'

const FIELD_COPY = CMS_PROJECT_MESSAGES.fields

const COLOR_OPTIONS = PROJECT_COLOR_TOKENS.map((colorToken) => ({
  value: colorToken,
  label: CMS_PROJECT_MESSAGES.colors[colorToken],
}))

/**
 * Lastra 3D: what the project's slab says (the line and the proof) and the
 * colour the project wears everywhere (`projects.colorToken`, the one place
 * it lives), with the slab as the gallery will draw it.
 */
export function SlabTab({
  fields,
  content,
  onFieldsChange,
  onContentChange,
}: ProjectTabProps) {
  return (
    <Section>
      <FormLayout>
        <Selector
          label={FIELD_COPY.colorToken}
          description={FIELD_COPY.colorHelp}
          options={COLOR_OPTIONS}
          value={fields.colorToken}
          onChange={(value) => {
            const colorToken = findChoice(PROJECT_COLOR_TOKENS, value)
            if (colorToken !== undefined) {
              onFieldsChange({ colorToken })
            }
          }}
        />
        <TextArea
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
        <VStack gap={2}>
          <Heading level={3}>{FIELD_COPY.slabPreview}</Heading>
          <VStack className="w-56 perspective-midrange">
            <Slab
              href="#"
              ordinal={String(fields.order).padStart(2, '0')}
              title={content.title}
              line={content.line}
              colorToken={fields.colorToken}
            />
          </VStack>
        </VStack>
      </FormLayout>
    </Section>
  )
}
