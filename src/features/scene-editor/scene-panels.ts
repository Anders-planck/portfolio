import { CMS_HOME_MESSAGES } from '../../shared/i18n/cms-home-messages'
import type { PreviewFace } from './face-tone'

const COPY = CMS_HOME_MESSAGES.scene

/** The panels in the order their buttons walk them: faces, then behaviour. */
export function toScenePanels(faces: readonly PreviewFace[]) {
  return [
    ...faces.map((face) => ({
      key: face.key,
      title: face.label || COPY.faceUnnamed(face.number),
      description: COPY.faceDescription(face.number),
    })),
    {
      key: 'motion',
      title: COPY.motionSection,
      description: COPY.motionDescription,
    },
    {
      key: 'measures',
      title: COPY.measuresSection,
      description: COPY.measuresDescription,
    },
    {
      key: 'interaction',
      title: COPY.interactionSection,
      description: COPY.interactionDescription,
    },
  ]
}
