import { TextArea } from '@astryxdesign/core/TextArea'
import { TextInput } from '@astryxdesign/core/TextInput'

import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import { CHAPTER_MODES } from './project-assist-modes'
import type { ProjectTabProps } from './project-tab-props'

const FIELD_COPY = CMS_PROJECT_MESSAGES.fields

/** The first chapter: the problem the project solves. */
export function ProblemFields({
  content,
  onContentChange,
  renderAssistant,
}: ProjectTabProps) {
  return (
    <>
      <TextInput
        label={FIELD_COPY.problemTitle}
        value={content.problemTitle}
        onChange={(problemTitle) => {
          onContentChange({ problemTitle })
        }}
      />
      <TextArea
        label={FIELD_COPY.problem}
        value={content.problem}
        rows={5}
        onChange={(problem) => {
          onContentChange({ problem })
        }}
      />
      {renderAssistant?.({
        field: 'problem',
        modes: CHAPTER_MODES,
        currentText: content.problem,
        onApply: (problem) => {
          onContentChange({ problem })
        },
      })}
    </>
  )
}
