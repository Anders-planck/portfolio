import { Grid } from '@astryxdesign/core/Grid'
import { VStack } from '@astryxdesign/core/VStack'
import { useState } from 'react'

import { toFaceNumber } from '../../entities/block/to-face-number'
import type { HomeEditorLimits } from '../../entities/home/home-query-options'
import type { ProjectChoice } from '../../entities/project/project-choices-query-options'
import type {
  ChapterMotion,
  SceneContent,
  SceneEdit,
  SceneFields,
} from '../../entities/scene/scene-draft'
import { BlockPreview, type SiteBlock } from './block-preview'
import type { PreviewFace } from './face-tone'
import { ScenePanel } from './scene-panel'
import { SceneRows, toBehaviourRows } from './scene-rows'
import { useSceneValues } from './use-scene-values'

/** A chapter of the page, as the preview and the motion panel name it. */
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

/** How far the Block has turned halfway through a chapter. */
function toMidTurnDeg(
  motions: readonly ChapterMotion[],
  chapterKey: string,
  restYawDeg: number,
): number {
  const index = motions.findIndex((motion) => motion.chapterKey === chapterKey)
  const before = motions
    .slice(0, Math.max(index, 0))
    .reduce((turned, motion) => turned + motion.turnDeg, 0)
  return restYawDeg + before + (motions[index]?.turnDeg ?? 0) / 2
}

/** The chapter the preview opens on: the first with a turn of its own. */
const FIRST_PREVIEW_CHAPTER = 1

/**
 * Home's scene in one locale (boards Scena): the faces and the behaviour as
 * rows, the Block drawn beside them, one panel for the row opened. It owns the
 * values being typed (LEN-05) and hands each change to `onEdit`, which the
 * autosave saves; the CMS keys it by locale. Face labels are the locale's;
 * everything else is shared.
 */
export function SceneEditor({
  initialFields,
  initialContent,
  projects,
  siteBlock,
  chapters,
  limits,
  isPublishable,
  onPublish,
  onEdit,
  onErrorChange,
  onLabelTooLongChange,
}: {
  initialFields: SceneFields
  initialContent: SceneContent
  projects: readonly ProjectChoice[]
  siteBlock: SiteBlock
  chapters: readonly SceneChapter[]
  /** The limits saving checks (`home.getEditorLimits`). */
  limits: HomeEditorLimits['scene']
  /** Everything typed is saved, so publishing sends what is on screen. */
  isPublishable: boolean
  onPublish: () => Promise<boolean>
  onEdit: (edit: SceneEdit) => void
  /** Whether a field holds something that cannot be saved. */
  onErrorChange: (isInError: boolean) => void
  /**
   * Whether a label is over its limit: then no label is saved, but what is
   * saved can still be published (ScenaLimite).
   */
  onLabelTooLongChange: (isTooLong: boolean) => void
}) {
  const values = useSceneValues(initialFields, initialContent, onEdit, {
    maxLength: limits.faceLabelMaxLength,
    onTooLongChange: onLabelTooLongChange,
  })
  const { fields, labels, editFields } = values
  const [openKey, setOpenKey] = useState<string | null>(null)
  const [chapterKey, setChapterKey] = useState(
    () => (chapters[FIRST_PREVIEW_CHAPTER] ?? chapters[0])?.key ?? '',
  )
  const motions = toChapterMotions(chapters, fields.chapterMotion)
  const motion = motions.find((entry) => entry.chapterKey === chapterKey)
  const faces: PreviewFace[] = fields.faces.map((face, faceIndex) => ({
    key: face.key,
    number: toFaceNumber(faceIndex),
    label: labels[face.key] ?? '',
    project: projects.find((project) => project.key === face.projectKey),
  }))

  const editMotion = (edit: Partial<ChapterMotion>) => {
    editFields({
      chapterMotion: motions.map((entry) =>
        entry.chapterKey === chapterKey ? { ...entry, ...edit } : entry,
      ),
    })
  }

  return (
    <>
      {/* The boards give the drawing a little more than the rows. Two columns
          by the room there is: the open panel takes its share. */}
      <VStack className="@container">
        <Grid
          columns={1}
          gap={4}
          className="@xl:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]"
        >
          <SceneRows
            faces={faces}
            behaviours={toBehaviourRows(fields, chapters.length)}
            openKey={openKey}
            onOpen={setOpenKey}
          />
          <BlockPreview
            siteBlock={siteBlock}
            faces={faces}
            size={fields.size}
            perspective={fields.perspective}
            tiltDeg={fields.tiltDeg}
            turnDeg={toMidTurnDeg(motions, chapterKey, siteBlock.restYawDeg)}
            // The board's preview stops before the contacts, which the
            // motion panel can still open.
            chapters={chapters.filter(
              ({ key }) => key !== 'contatti' || chapterKey === key,
            )}
            chapterKey={chapterKey}
            onChapterChange={setChapterKey}
          />
        </Grid>
      </VStack>
      <ScenePanel
        openKey={openKey}
        onOpenChange={setOpenKey}
        isPublishable={isPublishable}
        onPublish={onPublish}
        faces={faces}
        values={values}
        projects={projects}
        chapters={chapters}
        motion={motion}
        limits={limits}
        onChapterOpen={setChapterKey}
        onMotionChange={editMotion}
        onErrorChange={onErrorChange}
      />
    </>
  )
}
