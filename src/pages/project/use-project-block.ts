import { useState } from 'react'

import { toChapterNumber } from '../../entities/chapter/to-chapter-number'
import { usePlainText } from '../../entities/metric/use-plain-text'
import type { ReadyProject } from '../../entities/project/project-query-options'
import type { Locale } from '../../shared/i18n/locale'
import type { ProjectPageCopy } from './project-page-copy'
import { toStepTintClasses } from './step-tint'
import {
  toBlockFacesFromProject,
  toFaceCodeFromTitle,
} from './to-block-faces-from-project'
import { toProjectChapters } from './to-project-chapters'

/** The faces of the next project's Block, for the closing chapter. */
function toClosingFaces(
  { next, position }: ReadyProject,
  faceLabels: readonly [string, string, string, string],
  toText: ReturnType<typeof usePlainText>,
) {
  if (next === null) {
    return undefined
  }
  const title = toText(next.title)
  const place = (position.index % position.total) + 1
  return toBlockFacesFromProject({
    faceLabels,
    code: toFaceCodeFromTitle(title),
    colorToken: next.colorToken,
    next: {
      number: `${toChapterNumber(place)} / ${toChapterNumber(position.total)}`,
      title,
    },
  })
}

/**
 * What a project gives the Stage: its chapters, its Block's faces, and the
 * layers it opens into, with the one pointed at on the Block or in the list.
 */
export function useProjectBlock(
  project: ReadyProject,
  locale: Locale,
  copy: ProjectPageCopy,
) {
  const toText = usePlainText()
  const [activeIndex, setActiveIndex] = useState<number>()
  const { chapters: names } = copy
  const faceLabels = [
    names.problem,
    names.architecture,
    names.ai,
    names.limits,
  ] as const
  const closingFaces = toClosingFaces(project, faceLabels, toText)
  const layers = {
    items: project.architecture.map((step, stepIndex) => ({
      key: `${toText(step.title)}#${String(stepIndex)}`,
      number: toChapterNumber(stepIndex + 1),
      title: toText(step.title),
      colorClasses: toStepTintClasses(project, stepIndex),
    })),
    activeIndex,
    onPoint: setActiveIndex,
  }
  const chapters = toProjectChapters({
    project,
    locale,
    copy,
    toText,
    closingFaces,
    layers,
  })
  return {
    chapters,
    faces: toBlockFacesFromProject({
      faceLabels,
      code: toFaceCodeFromTitle(toText(project.title)),
      colorToken: project.colorToken,
    }),
    layers,
  }
}
