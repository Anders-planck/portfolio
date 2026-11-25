import { VStack } from '@astryxdesign/core/Stack'
import { useState } from 'react'

import type { HomeEditorLimits } from '../../entities/home/home-query-options'
import type { ProjectChoice } from '../../entities/project/project-choices-query-options'
import {
  type ChapterMotion,
  findFaceLabel,
  type SceneContent,
  type SceneEdit,
  type SceneFace,
  type SceneFields,
} from '../../entities/scene/scene-draft'
import { SceneBlockSettingsEditor } from './scene-block-settings-editor'
import { SceneFacesEditor } from './scene-faces-editor'
import { SceneMotionEditor } from './scene-motion-editor'

/** A chapter of the page, as the motion rows name it. */
export interface SceneChapter {
  key: string
  name: string
}

/** A chapter with no motion yet holds the Block still at full size. */
function toChapterMotions(
  chapters: readonly SceneChapter[],
  motions: readonly ChapterMotion[],
): ChapterMotion[] {
  return chapters.map(
    ({ key }) =>
      motions.find((motion) => motion.chapterKey === key) ?? {
        chapterKey: key,
        turnDeg: 0,
        scale: 1,
      },
  )
}

/**
 * Home's scene in one locale (cms-scena): faces, motion per chapter,
 * measures and interaction. It owns the values being typed (LEN-05) and
 * hands each change to `onEdit`, which the autosave saves; the CMS keys it
 * by locale. Face labels are the locale's; everything else is shared.
 */
export function SceneEditor({
  initialFields,
  initialContent,
  projects,
  chapters,
  limits,
  onEdit,
}: {
  initialFields: SceneFields
  initialContent: SceneContent
  projects: readonly ProjectChoice[]
  chapters: readonly SceneChapter[]
  /** The limits saving checks (`home.getEditorLimits`). */
  limits: HomeEditorLimits['scene']
  onEdit: (edit: SceneEdit) => void
}) {
  const [fields, setFields] = useState(initialFields)
  const [labels, setLabels] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      initialFields.faces.map((face) => [
        face.key,
        findFaceLabel(initialContent, face.key),
      ]),
    ),
  )
  const motions = toChapterMotions(chapters, fields.chapterMotion)

  const editFields = (edit: Partial<SceneFields>) => {
    setFields((current) => ({ ...current, ...edit }))
    onEdit({ fields: edit })
  }
  const editFace = (faceKey: string, edit: Partial<SceneFace>) => {
    editFields({
      faces: fields.faces.map((face) =>
        face.key === faceKey ? { ...face, ...edit } : face,
      ),
    })
  }
  const editLabel = (faceKey: string, label: string) => {
    const next = { ...labels, [faceKey]: label }
    setLabels(next)
    onEdit({
      content: {
        faces: fields.faces.map((face) => ({
          faceKey: face.key,
          label: next[face.key] ?? '',
        })),
      },
    })
  }

  return (
    <VStack gap={8}>
      <SceneFacesEditor
        faces={fields.faces}
        labels={labels}
        projects={projects}
        yearLimits={limits.year}
        onFaceChange={editFace}
        onLabelChange={editLabel}
      />
      <SceneMotionEditor
        motions={motions}
        limits={limits}
        chapterNames={Object.fromEntries(
          chapters.map((chapter) => [chapter.key, chapter.name]),
        )}
        onMotionChange={(chapterKey, edit) => {
          editFields({
            chapterMotion: motions.map((motion) =>
              motion.chapterKey === chapterKey
                ? { ...motion, ...edit }
                : motion,
            ),
          })
        }}
      />
      <SceneBlockSettingsEditor
        settings={fields}
        limits={limits}
        onChange={editFields}
      />
    </VStack>
  )
}
