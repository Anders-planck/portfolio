import type { ReactNode } from 'react'

import type { AiSharePreviewFigures } from '../../entities/project/ai-share-query-options'
import type {
  ProjectContent,
  ProjectFields,
} from '../../entities/project/project-draft'
import type { AiMode } from '../../features/ai-assist/ai-assist-types'
import type { Locale } from '../../shared/i18n/locale'

/** What a section asks of the AI assistant beside one of its text fields. */
export interface ProjectAssistantRequest {
  /** The field path of the text, as the translations name it. */
  field: string
  /** Which requests the assistant offers for this text. */
  modes: readonly AiMode[]
  currentText: string
  /** What the assistant does here, said before it is asked. */
  hint?: string
  /** Puts a text in the field; the editor then saves it. */
  onApply: (text: string) => void
}

/** A metric a figure of the project can be taken from. */
export interface MetricChoice {
  key: string
  label: string
  /** Its current reading as the site writes it; null before the first. */
  display: string | null
  /** The same reading as numbers; null before the first. */
  figure?: { value: number; total: number | null } | null | undefined
}

/**
 * What every section of the project editor gets: the values being typed and
 * how to change them. A change shows at once and is handed up to be saved.
 */
export interface ProjectTabProps {
  fields: ProjectFields
  content: ProjectContent
  onFieldsChange: (edit: Partial<ProjectFields>) => void
  onContentChange: (edit: Partial<ProjectContent>) => void
  /** The metrics the owner can pick from. */
  metricChoices: readonly MetricChoice[]
  /** The AI share the page will show; null without both readings. */
  aiShare: AiSharePreviewFigures
  /** The AI assistant for a field, shown under it; absent where there is none. */
  renderAssistant?: (request: ProjectAssistantRequest) => ReactNode
  /** What blocks a field, said under it, by the field's path. */
  fieldErrors?: Readonly<Record<string, string>>
  /** The field a row of Controlli led to: it takes the focus. */
  reachedField?: string | null
  /** Text a field refuses, by the field's path: shown, marked, never saved. */
  held?: HeldEntries
  /** Keeps the text a field refuses, or lets it go with null. */
  onHold?: (field: string, text: string | null) => void
}

/**
 * What the owner typed into the fields that refuse it, by field path. The page
 * keeps it while it is open: switching locale remounts the editor on what is
 * saved, and the wrong text must not be lost (decisioni 4g).
 */
export type HeldEntries = Readonly<Record<string, string>>

/**
 * The held text of a page: what is shared by every locale (`shared`), and
 * each locale's own for its translated fields.
 */
export type HeldScopes = Readonly<
  Partial<Record<Locale | 'shared', HeldEntries>>
>
