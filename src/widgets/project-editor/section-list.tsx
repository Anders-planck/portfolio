import { Button } from '@astryxdesign/core/Button'
import { HStack } from '@astryxdesign/core/Stack'
import { StatusDot } from '@astryxdesign/core/StatusDot'
import { Token } from '@astryxdesign/core/Token'

import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import { CmsIcon } from '../../shared/ui/cms/cms-icon'
import { CmsList, CmsRow } from '../../shared/ui/cms/cms-list'
import { CmsMark } from '../../shared/ui/cms/cms-mark'
import { CmsPanel } from '../../shared/ui/cms/cms-panel'
import { CMS_UI_MESSAGES } from '../../shared/ui/cms/cms-ui-messages'
import type { ProjectSection, ProjectSectionId } from './to-project-sections'

interface SectionListProps {
  sections: readonly ProjectSection[]
  openId: ProjectSectionId | null
  changed: ReadonlySet<string>
  onOpenChange: (openId: ProjectSectionId | null) => void
}

/** One row per section of the editor. */
export function SectionList({
  sections,
  openId,
  changed,
  onOpenChange,
}: SectionListProps) {
  return (
    <CmsList label={CMS_PROJECT_MESSAGES.editor.sectionsLabel}>
      {sections.map((section) => (
        <CmsRow
          key={section.id}
          lead={<CmsMark mark={section.mark} />}
          title={
            // A space, then the dot raised 1px, as `CmsSections` sets it.
            <>
              {section.title}
              {changed.has(section.id) && (
                <>
                  {' '}
                  <StatusDot
                    variant="warning"
                    label={CMS_UI_MESSAGES.changed}
                    className="inline-block -translate-y-px bg-(--cms-changed-color) align-baseline"
                  />
                </>
              )}
            </>
          }
          description={section.summary}
          // The board keeps the flag's column, empty too: it costs a gap.
          meta={section.badge === undefined && <HStack />}
          end={section.badge}
          isSelected={section.id === openId}
          onClick={() => {
            onOpenChange(section.id)
          }}
        />
      ))}
    </CmsList>
  )
}

function SectionSteps({
  previous,
  next,
  onOpenChange,
}: {
  previous: ProjectSection | undefined
  next: ProjectSection | undefined
  onOpenChange: SectionListProps['onOpenChange']
}) {
  return (
    <>
      {previous !== undefined && (
        <Button
          className="h-11"
          icon={<CmsIcon name="previous" />}
          label={previous.step}
          onClick={() => {
            onOpenChange(previous.id)
          }}
        />
      )}
      {next !== undefined && (
        <Button
          size="lg"
          variant="primary"
          className="flex-1"
          endContent={<CmsIcon name="chevron" />}
          label={next.step}
          onClick={() => {
            onOpenChange(next.id)
          }}
        />
      )}
    </>
  )
}

/** The open section's fields, with the previous and next one at its foot. */
export function SectionPanel({
  sections,
  openId,
  changed,
  onOpenChange,
}: SectionListProps) {
  const position = sections.findIndex(({ id }) => id === openId)
  const open = sections[position]
  if (open === undefined) {
    return null
  }
  const toNeighbour = (step: number) =>
    sections[(position + step + sections.length) % sections.length]
  return (
    <CmsPanel
      isOpen
      itemKey={open.id}
      title={open.title}
      description={open.description}
      badge={
        changed.has(open.id) ? (
          <Token color="blue" label={CMS_UI_MESSAGES.sectionChanged} />
        ) : (
          open.panelBadge
        )
      }
      onClose={() => {
        onOpenChange(null)
      }}
      footer={
        open.footer ?? (
          <SectionSteps
            previous={toNeighbour(-1)}
            next={toNeighbour(1)}
            onOpenChange={onOpenChange}
          />
        )
      }
    >
      {open.fields}
    </CmsPanel>
  )
}
