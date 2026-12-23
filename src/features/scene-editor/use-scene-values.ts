import { useState } from 'react'

import {
  findFaceLabel,
  type SceneContent,
  type SceneEdit,
  type SceneFace,
  type SceneFields,
} from '../../entities/scene/scene-draft'

/** The values being typed (LEN-05), each change handed on to be saved. */
export function useSceneValues(
  initialFields: SceneFields,
  initialContent: SceneContent,
  onEdit: (edit: SceneEdit) => void,
) {
  const [fields, setFields] = useState(initialFields)
  const [labels, setLabels] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      initialFields.faces.map((face) => [
        face.key,
        findFaceLabel(initialContent, face.key),
      ]),
    ),
  )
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
  return { fields, labels, editFields, editFace, editLabel }
}
