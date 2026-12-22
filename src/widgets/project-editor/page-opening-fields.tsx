import { Selector } from '@astryxdesign/core/Selector'
import { TextInput } from '@astryxdesign/core/TextInput'

import {
  findChoice,
  PROJECT_COLOR_TOKENS,
} from '../../entities/project/project-options'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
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

/**
 * What the project page says above its figures and below them, and the two
 * colours it may wear besides the slab's.
 */
export function PageOpeningFields({
  fields,
  content,
  onFieldsChange,
  onContentChange,
}: ProjectTabProps) {
  return (
    <>
      <TextInput
        label={FIELD_COPY.whenText}
        description={FIELD_COPY.whenTextHelp}
        value={content.whenText}
        onChange={(whenText) => {
          onContentChange({ whenText })
        }}
      />
      <TextInput
        label={FIELD_COPY.sourceText}
        value={content.sourceText}
        onChange={(sourceText) => {
          onContentChange({ sourceText })
        }}
      />
      {(['tagColorToken', 'lastStepColorToken'] as const).map((field) => (
        <Selector
          key={field}
          label={FIELD_COPY[field]}
          options={TINT_OPTIONS}
          value={fields[field] || SLAB_CHOICE}
          onChange={(value) => {
            onFieldsChange({ [field]: findChoice(TINTS, value) ?? '' })
          }}
        />
      ))}
    </>
  )
}
