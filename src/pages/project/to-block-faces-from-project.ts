import type { ProjectColorToken } from '../../entities/project/project-color'
import type { BlockFaces } from '../../features/block/block-face'

/**
 * The Block of a project page (resolution 3, GLOSSARY: on a project page a
 * face is a chapter): four faces, one per chapter after the opening. The
 * first wears the project's colour and the third the accent (teal when the
 * project is the accent itself); the others keep the mockup's fixed colours.
 * `code` is the small line opposite the face number. With `next`, the Block
 * of the closing chapter: the next project's colours and code, its place and
 * title on the first face.
 */
export function toBlockFacesFromProject({
  faceLabels,
  code,
  colorToken,
  next,
}: {
  /** Problem, architecture, AI, limits, in that order. */
  faceLabels: readonly [string, string, string, string]
  code: string
  colorToken: ProjectColorToken
  next?: { number: string; title: string } | undefined
}): BlockFaces {
  const [problem, architecture, ai, limits] = faceLabels
  const face = (key: string, label: string, color: ProjectColorToken) => ({
    key,
    label,
    detail: code,
    isDetailShown: true,
    isLabelTight: true,
    colorToken: color,
  })
  const first = face('problema', problem, colorToken)
  return [
    next === undefined
      ? first
      : { ...first, label: next.title, number: next.number, detail: '' },
    face('architettura', architecture, 'surface'),
    face('ai', ai, colorToken === 'accent' ? 'teal' : 'accent'),
    face('limiti', limits, 'yellow'),
  ]
}

/** The first word of a title in capitals: the mockup's face code. */
export function toFaceCodeFromTitle(title: string): string {
  return (title.split(' ')[0] ?? '').toUpperCase()
}
