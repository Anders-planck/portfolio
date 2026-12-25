import {
  type DraftEditOf,
  type EditableDraftOf,
  editableDraftQueryOptions,
} from '../../shared/convex/editable-draft-query-options'
import type { Locale } from '../../shared/i18n/locale'

/** Home's Block is one scene document (ADR 0003): `scene/home`. */
export const HOME_SCENE_DOCUMENT = { collection: 'scene', key: 'home' } as const

export type EditableSceneDraft = EditableDraftOf<'scene'>
export type SceneFields = EditableSceneDraft['fields']
export type SceneContent = EditableSceneDraft['content']
export type SceneFace = SceneFields['faces'][number]
export type ChapterMotion = SceneFields['chapterMotion'][number]

/** What a chapter's motion is when it names no stage, arrangement or pacing. */
export const DEFAULT_CHAPTER_LOOK = {
  stageOffset: { xRem: 0, yRem: 0 },
  arrangement: 'block',
  turnEasing: 'linear',
} as const satisfies Pick<
  ChapterMotion,
  'stageOffset' | 'arrangement' | 'turnEasing'
>

/** One live-save edit: some scene settings and/or the face labels of the locale. */
export interface SceneEdit {
  fields?: Partial<SceneFields>
  content?: Partial<SceneContent>
}

/** The draft of Home's scene in one locale. */
export function homeSceneDraftQueryOptions(locale: Locale) {
  return editableDraftQueryOptions(HOME_SCENE_DOCUMENT, locale)
}

/** The `saveDraft` edit for an edit of Home's scene in `locale`. */
export function toDraftEditFromSceneEdit(
  edit: SceneEdit,
  locale: Locale,
): DraftEditOf<'scene'> {
  return {
    ...HOME_SCENE_DOCUMENT,
    ...(edit.fields === undefined ? {} : { fields: edit.fields }),
    ...(edit.content === undefined
      ? {}
      : { localeEdit: { locale, content: edit.content } }),
  }
}

/** The label of a face in the locale on screen, empty before its first edit. */
export function findFaceLabel(content: SceneContent, faceKey: string): string {
  return content.faces.find((face) => face.faceKey === faceKey)?.label ?? ''
}

/** Past its limit a face label is not saved (`SCENE_LIMITS.faceLabelMaxLength`). */
export function isFaceLabelTooLong(label: string, maxLength: number): boolean {
  return label.length > maxLength
}

/** Out of its range a face year is not saved (`SCENE_LIMITS.year`). */
export function isFaceYearOutOfRange(
  year: number,
  { min, max }: { min: number; max: number },
): boolean {
  return year < min || year > max
}
