import { useEffect, useEffectEvent, useState } from 'react'

import {
  findFaceLabel,
  isFaceLabelTooLong,
  type SceneContent,
  type SceneEdit,
  type SceneFace,
  type SceneFields,
} from '../../entities/scene/scene-draft'

const isAnyLabelTooLong = (labels: Record<string, string>, maxLength: number) =>
  Object.values(labels).some((label) => isFaceLabelTooLong(label, maxLength))

/**
 * The values being typed (LEN-05), each change handed on to be saved. While a
 * label is too long no label is (they are saved together), and it says so.
 */
export function useSceneValues(
  initialFields: SceneFields,
  initialContent: SceneContent,
  onEdit: (edit: SceneEdit) => void,
  labelLimit: {
    maxLength: number
    onTooLongChange: (isTooLong: boolean) => void
  },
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
    if (isAnyLabelTooLong(next, labelLimit.maxLength)) {
      return
    }
    onEdit({
      content: {
        faces: fields.faces.map((face) => ({
          faceKey: face.key,
          label: next[face.key] ?? '',
        })),
      },
    })
  }
  const isTooLong = isAnyLabelTooLong(labels, labelLimit.maxLength)
  const reportTooLong = useEffectEvent(labelLimit.onTooLongChange)
  useEffect(() => {
    reportTooLong(isTooLong)
  }, [isTooLong])
  return { fields, labels, editFields, editFace, editLabel }
}
