import type { ProjectColorToken } from '../../entities/project/project-color'
import type { BlockFaces } from '../../features/block/block-face'

/**
 * The Block of a project page (resolution 3, GLOSSARY: on a project page a
 * face is a chapter): four faces, one per chapter after the opening. The
 * first wears the project's colour; the others keep the mockup's fixed
 * colours. `code` is the small line opposite the face number.
 */
export function toBlockFacesFromProject({
  faceLabels,
  code,
  colorToken,
}: {
  /** Problem, architecture, AI, limits, in that order. */
  faceLabels: readonly [string, string, string, string]
  code: string
  colorToken: ProjectColorToken
}): BlockFaces {
  const [problem, architecture, ai, limits] = faceLabels
  return [
    { key: 'problema', label: problem, detail: code, colorToken },
    {
      key: 'architettura',
      label: architecture,
      detail: code,
      colorToken: 'surface',
    },
    { key: 'ai', label: ai, detail: code, colorToken: 'accent' },
    { key: 'limiti', label: limits, detail: code, colorToken: 'yellow' },
  ]
}

/** The first word of a title in capitals: the mockup's face code. */
export function toFaceCodeFromTitle(title: string): string {
  return (title.split(' ')[0] ?? '').toUpperCase()
}
