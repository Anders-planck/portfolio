import { Grid } from '@astryxdesign/core/Grid'
import { useState } from 'react'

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
  renderAssistant,
  metricChoices,
  address,
  openId,
  onOpenChange,
  changed,
  checks,
}: {
  metricChoices: ProjectTabProps['metricChoices']
  initialFields: ProjectFields
  initialContent: ProjectContent
  onEdit: (edit: ProjectEdit) => void
  /** The AI assistant for a text field, shown under it. */
  renderAssistant?: ProjectTabProps['renderAssistant']
  address: PageAddress
  openId: ProjectSectionId | null
  onOpenChange: (openId: ProjectSectionId | null) => void
  /** The sections whose draft differs from the site. */
  changed: ReadonlySet<string>
  /** The last section, which the screen fills: the rules and publish. */
  checks: ProjectSection
}) {
  const [fields, setFields] = useState(initialFields)
  const [content, setContent] = useState(initialContent)
  const [newStat, setNewStat] = useState(EMPTY_STAT)
  const isPhone = useIsPhoneCms()

  const tabProps: ProjectTabProps = {
    fields,
    content,
    metricChoices,
    onFieldsChange: (edit) => {
      setFields((current) => ({ ...current, ...edit }))
      onEdit({ fields: edit })
    },
    onContentChange: (edit) => {
      setContent((current) => ({ ...current, ...edit }))
      onEdit({ content: edit })
    },
    ...(renderAssistant === undefined ? {} : { renderAssistant }),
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
      <Grid
        gap={4}
        align="start"
        className={isPhone ? '' : 'grid-cols-(--cms-editor-columns)'}
      >
        <SectionList {...listProps} />
        {!isPhone && <ProjectPreview {...tabProps} />}
      </Grid>
      <SectionPanel {...listProps} />
    </>
  )
}
