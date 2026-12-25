import { useEffect, useEffectEvent, useState } from 'react'

import {
  findFaceLabel,
  isFaceLabelTooLong,
  type SceneContent,
  type SceneEdit,
  type SceneFace,
  type SceneFields,
} from '../../entities/scene/scene-draft'

const isAnyLabelTooLong = (labels: FaceLabels, maxLength: number) =>
  Object.values(labels).some((label) => isFaceLabelTooLong(label, maxLength))

/** The locale's face labels by face key. */
export type FaceLabels = Record<string, string>

/**
 * The labels held back while one is over its limit (ScenaLimite), kept by
 * the page so a trip to another locale does not lose them.
 */
export interface LabelHold {
  held: FaceLabels | null
  onHeldChange: (labels: FaceLabels | null) => void
}

/**
 * The values being typed (LEN-05), each change handed on to be saved. While a
 * label is too long no label is (they are saved together): the labels held
 * back are handed on instead, and come back as `held` when the locale opens
 * again.
 */
export function useSceneValues(
  initialFields: SceneFields,
  initialContent: SceneContent,
  onEdit: (edit: SceneEdit) => void,
  labelLimit: LabelHold & { maxLength: number },
) {
  const [fields, setFields] = useState(initialFields)
  const [labels, setLabels] = useState<FaceLabels>(
    () =>
      labelLimit.held ??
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
  const reportHeld = useEffectEvent(labelLimit.onHeldChange)
  useEffect(() => {
    reportHeld(isTooLong ? labels : null)
  }, [isTooLong, labels])
  return { fields, labels, editFields, editFace, editLabel }
}
