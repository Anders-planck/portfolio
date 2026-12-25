import { useEffect, useEffectEvent, useState } from 'react'

import {
  findFaceLabel,
  isFaceLabelTooLong,
  isFaceYearOutOfRange,
  type SceneContent,
  type SceneEdit,
  type SceneFace,
  type SceneFields,
} from '../../entities/scene/scene-draft'

const isAnyLabelTooLong = (labels: FaceLabels, maxLength: number) =>
  Object.values(labels).some((label) => isFaceLabelTooLong(label, maxLength))

/** The locale's face labels by face key. */
export type FaceLabels = Record<string, string>

/** The face years held back while out of range, by face key. */
export type FaceYears = Record<string, number>

/**
 * What is held back, not saved, while a field is in error (ScenaLimite), kept
 * by the page so a trip to another locale does not lose it: the locale's
 * labels, and the years, which no locale translates.
 */
export interface SceneHold {
  labels: FaceLabels | null
  onLabelsChange: (labels: FaceLabels | null) => void
  years: FaceYears
  onYearsChange: (years: FaceYears) => void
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
  hold: SceneHold & {
    labelMaxLength: number
    yearLimits: { min: number; max: number }
  },
) {
  const [fields, setFields] = useState(initialFields)
  const [labels, setLabels] = useState<FaceLabels>(
    () =>
      hold.labels ??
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
    if (edit.year !== undefined) {
      // Only the year in error stops: the face keeps its saved one.
      const years = Object.fromEntries(
        Object.entries(hold.years).filter(([key]) => key !== faceKey),
      )
      if (isFaceYearOutOfRange(edit.year, hold.yearLimits)) {
        hold.onYearsChange({ ...years, [faceKey]: edit.year })
        return
      }
      hold.onYearsChange(years)
    }
    editFields({
      faces: fields.faces.map((face) =>
        face.key === faceKey ? { ...face, ...edit } : face,
      ),
    })
  }
  const editLabel = (faceKey: string, label: string) => {
    const next = { ...labels, [faceKey]: label }
    setLabels(next)
    if (isAnyLabelTooLong(next, hold.labelMaxLength)) {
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
  const isTooLong = isAnyLabelTooLong(labels, hold.labelMaxLength)
  const reportHeld = useEffectEvent(hold.onLabelsChange)
  useEffect(() => {
    reportHeld(isTooLong ? labels : null)
  }, [isTooLong, labels])
  return {
    fields,
    labels,
    heldYears: hold.years,
    editFields,
    editFace,
    editLabel,
  }
}
