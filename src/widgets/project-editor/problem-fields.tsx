import { TextArea } from '@astryxdesign/core/TextArea'
import { TextInput } from '@astryxdesign/core/TextInput'
import { useEffect, useRef } from 'react'

import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import { FieldHint } from '../../shared/ui/field-hint'
import { CHAPTER_MODES } from './project-assist-modes'
import type { ProjectTabProps } from './project-tab-props'

const FIELD_COPY = CMS_PROJECT_MESSAGES.fields

/** The first chapter: the problem the project solves. */
export function ProblemFields({
  content,
  onContentChange,
  renderAssistant,
  fieldErrors = {},
  reachedField = null,
}: ProjectTabProps) {
  const inputs = useRef<Record<string, HTMLElement | null>>({})
  // On opening: the field takes the focus and the panel leaves it there.
  useEffect(() => {
    if (reachedField !== null) {
      inputs.current[reachedField]?.focus()
    }
  }, [reachedField])
  const titleError = fieldErrors.problemTitle ?? null
  const problemError = fieldErrors.problem ?? null
  return (
    <>
      <FieldHint hint={titleError} isError>
        {(hintId) => (
          <TextInput
            label={FIELD_COPY.problemTitle}
            value={content.problemTitle}
            aria-describedby={hintId}
            {...(titleError !== null && { status: { type: 'error' } })}
            onChange={(problemTitle) => {
              onContentChange({ problemTitle })
            }}
            ref={(element) => {
              inputs.current.problemTitle = element
            }}
          />
        )}
      </FieldHint>
      <FieldHint hint={problemError} isError>
        {(hintId) => (
          <TextArea
            label={FIELD_COPY.problem}
            value={content.problem}
            rows={5}
            aria-describedby={hintId}
            {...(problemError !== null && { status: { type: 'error' } })}
            onChange={(problem) => {
              onContentChange({ problem })
            }}
            ref={(element) => {
              inputs.current.problem = element
            }}
          />
        )}
      </FieldHint>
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
