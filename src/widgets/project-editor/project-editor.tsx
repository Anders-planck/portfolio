import { Grid } from '@astryxdesign/core/Grid'
import { VStack } from '@astryxdesign/core/Stack'
import { useState } from 'react'

import { useFollowedDraft } from '../../entities/draft/use-followed-draft'
import type {
  ProjectContent,
  ProjectEdit,
  ProjectFields,
} from '../../entities/project/project-draft'
import { useIsPhoneCms } from '../../shared/ui/cms/use-cms-viewport'
import { ProjectPreview } from './project-preview'
import type { ProjectTabProps } from './project-tab-props'
import { SectionList, SectionPanel } from './section-list'
import type { PageAddress } from './seo-fields'
import { EMPTY_STAT } from './stats-fields'
import {
  type ProjectSection,
  type ProjectSectionId,
  toProjectSections,
} from './to-project-sections'

/**
 * The project form in one locale: a row per section, the open one in the
 * panel, and the preview beside them. It owns the values being typed (LEN-05)
 * across sections and hands each change to `onEdit`, which saves it; the CMS
 * keys it by locale.
 */
export function ProjectEditor({
  initialFields,
  initialContent,
  onEdit,
  isSaved = true,
  renderAssistant,
  metricChoices,
  aiShare,
  address,
  openId,
  onOpenChange,
  changed,
  checks,
  fieldErrors,
  reachedField,
  held,
  onHold,
}: {
  metricChoices: ProjectTabProps['metricChoices']
  aiShare: ProjectTabProps['aiShare']
  initialFields: ProjectFields
  initialContent: ProjectContent
  onEdit: (edit: ProjectEdit) => void
  /** Nothing typed here is waiting: take what was saved elsewhere. */
  isSaved?: boolean
  /** The AI assistant for a text field, shown under it. */
  renderAssistant?: ProjectTabProps['renderAssistant']
  address: PageAddress
  openId: ProjectSectionId | null
  onOpenChange: (openId: ProjectSectionId | null) => void
  /** The sections whose draft differs from the site. */
  changed: ReadonlySet<string>
  /** The last section, which the screen fills: the rules and publish. */
  checks: ProjectSection
  fieldErrors?: ProjectTabProps['fieldErrors']
  reachedField?: ProjectTabProps['reachedField']
  held?: ProjectTabProps['held']
  onHold?: ProjectTabProps['onHold']
}) {
  const [fields, setFields] = useFollowedDraft(initialFields, isSaved)
  const [content, setContent] = useFollowedDraft(initialContent, isSaved)
  const [newStat, setNewStat] = useState(EMPTY_STAT)
  const isPhone = useIsPhoneCms()

  const tabProps: ProjectTabProps = {
    fields,
    content,
    metricChoices,
    aiShare,
    onFieldsChange: (edit) => {
      setFields(edit)
      onEdit({ fields: edit })
    },
    onContentChange: (edit) => {
      setContent(edit)
      onEdit({ content: edit })
    },
    ...(renderAssistant === undefined ? {} : { renderAssistant }),
    ...(fieldErrors === undefined ? {} : { fieldErrors }),
    ...(reachedField === undefined ? {} : { reachedField }),
    ...(held === undefined ? {} : { held }),
    ...(onHold === undefined ? {} : { onHold }),
  }
  const sections = [
    ...toProjectSections(tabProps, {
      address,
      newStat: { stat: newStat, onChange: setNewStat },
    }),
    checks,
  ]
  const listProps = { sections, openId, changed, onOpenChange }

  return (
    <>
      {/* Beside an open panel the column can be too narrow for two: the
          preview goes under the sections, whose names stay whole. */}
      <VStack className="@container">
        <Grid
          gap={4}
          align="start"
          className={
            isPhone
              ? ''
              : 'grid-cols-(--cms-editor-columns) @max-xl:grid-cols-1'
          }
        >
          <SectionList {...listProps} />
          {!isPhone && <ProjectPreview {...tabProps} />}
        </Grid>
      </VStack>
      <SectionPanel {...listProps} />
    </>
  )
}
