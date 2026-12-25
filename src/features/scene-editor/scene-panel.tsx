import { Button } from '@astryxdesign/core/Button'

import type { HomeEditorLimits } from '../../entities/home/home-query-options'
import type { ProjectChoice } from '../../entities/project/project-choices-query-options'
import type { ChapterMotion } from '../../entities/scene/scene-draft'
import { CMS_HOME_MESSAGES } from '../../shared/i18n/cms-home-messages'
import { StepPanel } from '../../shared/ui/step-panel'
import { FacePanel } from './face-panel'
import type { PreviewFace } from './face-tone'
import { InteractionPanel } from './interaction-panel'
import { MeasuresPanel } from './measures-panel'
import { MotionPanel } from './motion-panel'
import { toScenePanels } from './scene-panels'
import type { useSceneValues } from './use-scene-values'

/** The fields of the section open in the panel. */
function ScenePanelBody({
  panelKey,
  face,
  faces,
  values,
  projects,
  chapters,
  motion,
  limits,
  onChapterOpen,
  onMotionChange,
  onErrorChange,
}: {
  panelKey: string
  /** The face open, when the section is a face. */
  face: PreviewFace | undefined
  faces: readonly PreviewFace[]
  values: ReturnType<typeof useSceneValues>
  projects: readonly ProjectChoice[]
  chapters: readonly { key: string; name: string }[]
  motion: ChapterMotion | undefined
  limits: HomeEditorLimits['scene']
  onChapterOpen: (chapterKey: string) => void
  onMotionChange: (edit: Partial<ChapterMotion>) => void
  onErrorChange: (isInError: boolean) => void
}) {
  const { fields, heldYears, editFields, editFace, editLabel } = values
  if (face !== undefined) {
    return (
      <FacePanel
        face={face}
        year={
          heldYears[face.key] ??
          fields.faces.find(({ key }) => key === face.key)?.year ??
          0
        }
        projects={projects}
        yearLimits={limits.year}
        labelMaxLength={limits.faceLabelMaxLength}
        onYearErrorChange={onErrorChange}
        onFaceChange={(edit) => {
          editFace(face.key, edit)
        }}
        onLabelChange={(label) => {
          editLabel(face.key, label)
        }}
      />
    )
  }
  if (panelKey === 'motion') {
    return (
      motion !== undefined && (
        <MotionPanel
          motion={motion}
          chapters={chapters}
          faces={faces}
          limits={limits}
          onChapterOpen={onChapterOpen}
          onChange={onMotionChange}
        />
      )
    )
  }
  return panelKey === 'measures' ? (
    <MeasuresPanel settings={fields} limits={limits} onChange={editFields} />
  ) : (
    <InteractionPanel settings={fields} limits={limits} onChange={editFields} />
  )
}

const COPY = CMS_HOME_MESSAGES.scene

/** What the last panel's primary button does. */
function PublishButton({
  isPublishable,
  onPublish,
  onDone,
}: {
  isPublishable: boolean
  onPublish: () => Promise<boolean>
  onDone: () => void
}) {
  return (
    <Button
      size="lg"
      variant="primary"
      className="flex-1"
      label={COPY.publish}
      isDisabled={!isPublishable}
      clickAction={async () => {
        await onPublish()
        // What publishing answered is said on the page.
        onDone()
      }}
    />
  )
}

/** The panel of the row opened, walked by the buttons at its foot. */
export function ScenePanel({
  openKey,
  onOpenChange,
  isPublishable,
  onPublish,
  ...body
}: {
  openKey: string | null
  onOpenChange: (openKey: string | null) => void
  isPublishable: boolean
  onPublish: () => Promise<boolean>
} & Omit<Parameters<typeof ScenePanelBody>[0], 'panelKey' | 'face'>) {
  const panels = toScenePanels(body.faces)
  const openIndex = panels.findIndex((panel) => panel.key === openKey)
  const open = panels[openIndex]
  const toStep = (index: number) => {
    const panel = panels[index]
    return panel === undefined
      ? undefined
      : {
          name: panel.title,
          open: () => {
            onOpenChange(panel.key)
          },
        }
  }
  const close = () => {
    onOpenChange(null)
  }

  if (open === undefined) {
    return null
  }
  return (
    <StepPanel
      itemKey={open.key}
      title={open.title}
      description={open.description}
      previous={toStep(openIndex - 1)}
      next={toStep(openIndex + 1)}
      hasPreviousIcon
      onClose={close}
      {...(openIndex === panels.length - 1 && {
        last: (
          <PublishButton
            isPublishable={isPublishable}
            onPublish={onPublish}
            onDone={close}
          />
        ),
      })}
    >
      <ScenePanelBody
        {...body}
        panelKey={open.key}
        face={body.faces.find((face) => face.key === open.key)}
      />
    </StepPanel>
  )
}
