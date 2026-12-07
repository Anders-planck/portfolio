import type { ProjectChoice } from '../../entities/project/project-choices-query-options'
import type {
  SceneContent,
  SceneFields,
} from '../../entities/scene/scene-draft'

/** Home's scene as the seed leaves it, with two faces labelled in Italian. */
export const SCENE_FIELDS: SceneFields = {
  faces: [
    { key: 'frontend', year: 2026, projectKey: 'madisoft' },
    { key: 'backend', year: 2025, projectKey: 'sdk' },
    { key: 'mobile', year: 2025, projectKey: null },
    { key: 'ai', year: 2026, projectKey: null },
  ],
  size: 'medium',
  perspective: 'distant',
  tiltDeg: 14,
  chapterMotion: [{ chapterKey: 'hero', turnDeg: 120, scale: 1 }],
  drag: { isEnabled: true, pitchLimitDeg: 20 },
  pointerFollow: { isEnabled: true, yawDeg: 30, pitchDeg: 10, afterTurnDeg: 6 },
}

export const SCENE_CONTENT: SceneContent = {
  faces: [
    { faceKey: 'frontend', label: 'Frontend' },
    { faceKey: 'backend', label: 'Backend' },
  ],
}

export const PROJECTS: ProjectChoice[] = [
  { key: 'madisoft', title: 'Madisoft', colorToken: 'surface' },
  { key: 'sdk', title: 'SDK e-receipts', colorToken: 'blue' },
]

export const CHAPTERS = [
  { key: 'hero', name: 'Hero' },
  { key: 'discipline', name: 'Discipline' },
]
