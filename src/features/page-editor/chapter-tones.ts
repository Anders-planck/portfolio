import { PROJECT_COLOR_CLASSES } from '../../entities/project/project-color'

/** The colours the chapters take in turn on this screen, to tell them apart. */
const TONES = [
  PROJECT_COLOR_CLASSES.accent,
  PROJECT_COLOR_CLASSES.blue,
  PROJECT_COLOR_CLASSES.orange,
  PROJECT_COLOR_CLASSES.yellow,
  PROJECT_COLOR_CLASSES.teal,
  PROJECT_COLOR_CLASSES.gray,
] as const

export function toChapterToneClasses(chapterIndex: number): string {
  return TONES[chapterIndex % TONES.length] ?? TONES[0]
}
