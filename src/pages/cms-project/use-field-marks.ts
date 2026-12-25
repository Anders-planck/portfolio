import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'

import { projectChecksQueryOptions } from '../../entities/project/project-draft'
import { toFindingText } from '../../entities/release/to-finding-text'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import type { Locale } from '../../shared/i18n/locale'
import {
  isMarkedFinding,
  MARKED_FIELD_SECTIONS,
} from '../../widgets/project-editor/marked-fields'
import type { ProjectSectionId } from '../../widgets/project-editor/to-project-sections'

const FIELD_ERRORS = CMS_PROJECT_MESSAGES.editor.checks.fieldErrors

/**
 * The fields the editor marks: each with its first block said under it, and
 * the one a row of Controlli led to, which takes the focus until another
 * section is opened.
 */
export function useFieldMarks({
  projectKey,
  locale,
  onOpenChange,
}: {
  projectKey: string
  locale: Locale
  onOpenChange: (openId: ProjectSectionId | null) => void
}) {
  const [reachedField, setReachedField] = useState<string | null>(null)
  const findings = useQuery(projectChecksQueryOptions(projectKey))
  const marked = (findings.data ?? []).filter((finding) =>
    isMarkedFinding(finding, locale),
  )
  // Reversed: the first block on a field is the one kept.
  const fieldErrors: Record<string, string> = Object.fromEntries(
    marked
      .map(({ rule, field }): [string, string] => [
        field,
        FIELD_ERRORS[rule] ?? toFindingText(rule),
      ])
      .reverse(),
  )
  return {
    fieldErrors,
    reachedField,
    reachField: (field: string) => {
      setReachedField(field)
      onOpenChange(MARKED_FIELD_SECTIONS[field] ?? null)
    },
    openSection: (openId: ProjectSectionId | null) => {
      setReachedField(null)
      onOpenChange(openId)
    },
  }
}
