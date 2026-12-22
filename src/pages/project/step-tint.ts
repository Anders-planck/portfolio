import { PROJECT_TINT_CLASSES } from '../../entities/project/project-color'
import type { ReadyProject } from '../../entities/project/project-query-options'

/**
 * The colours of one architecture item, on its layer and beside its row:
 * accent when emphasised, the last one may be tinted.
 */
export function toStepTintClasses(project: ReadyProject, stepIndex: number) {
  if (project.architecture[stepIndex]?.isEmphasis === true) {
    return PROJECT_TINT_CLASSES.accent
  }
  const isLast = stepIndex === project.architecture.length - 1
  return isLast && project.lastStepColorToken !== ''
    ? PROJECT_TINT_CLASSES[project.lastStepColorToken]
    : PROJECT_TINT_CLASSES.surface
}
