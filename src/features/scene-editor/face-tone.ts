import type { ProjectChoice } from '../../entities/project/project-choices-query-options'
import { PROJECT_COLOR_CLASSES } from '../../entities/project/project-color'

/** A face wears its project's colour; with no project it is neutral. */
export function toFaceToneClasses(project: ProjectChoice | undefined): string {
  return PROJECT_COLOR_CLASSES[project?.colorToken ?? 'surface']
}

/** A face as the lists and the preview name and paint it. */
export interface PreviewFace {
  key: string
  number: string
  label: string
  project: ProjectChoice | undefined
}
