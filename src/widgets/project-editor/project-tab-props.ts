import type { ReactNode } from 'react'

import type {
  ProjectContent,
  ProjectFields,
} from '../../entities/project/project-draft'
import type { AiMode } from '../../features/ai-assist/ai-assist-types'

/** What a tab asks of the AI assistant beside one of its text fields. */
export interface ProjectAssistantRequest {
  /** The field path of the text, as the translations name it. */
  field: string
  /** Which requests the assistant offers for this text. */
  modes: readonly AiMode[]
  currentText: string
  /** Puts a text in the field; the editor then saves it. */
  onApply: (text: string) => void
}

/** A metric a figure of the project can be taken from. */
export interface MetricChoice {
  key: string
  label: string
  /** Its current reading as the site writes it; null before the first. */
  display: string | null
}

/**
 * What every tab of the project editor gets: the values being typed and how
 * to change them. A change shows at once and is handed up to be saved.
 */
export interface ProjectTabProps {
  fields: ProjectFields
  content: ProjectContent
  onFieldsChange: (edit: Partial<ProjectFields>) => void
  onContentChange: (edit: Partial<ProjectContent>) => void
  /** The metrics the owner can pick from. */
  metricChoices: readonly MetricChoice[]
  /** The AI assistant for a field, shown under it; absent where there is none. */
  renderAssistant?: (request: ProjectAssistantRequest) => ReactNode
}
