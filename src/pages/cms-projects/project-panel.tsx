import { Button } from '@astryxdesign/core/Button'
import { Grid } from '@astryxdesign/core/Grid'
import { HStack } from '@astryxdesign/core/Stack'
import { Switch } from '@astryxdesign/core/Switch'
import { Token } from '@astryxdesign/core/Token'
import type { Ref } from 'react'

import type { ProjectRow } from '../../entities/project/project-draft'
import { toRowStatus } from '../../entities/project/to-row-status'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import { CMS_PATHNAME } from '../../shared/router/is-cms-pathname'
import { CmsIcon } from '../../shared/ui/cms/cms-icon'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { CmsPanel } from '../../shared/ui/cms/cms-panel'
import type { CmsTone } from '../../shared/ui/cms/cms-status'
import { ProjectFindings } from './project-findings'
import { ProjectLocaleBars } from './project-locale-bars'
import { toRowPeriod, toRowTitle } from './project-row-facts'
import { ProjectSlabPreview } from './project-slab-preview'
import { useProjectRowChanges } from './use-project-row-changes'

const LIST_COPY = CMS_PROJECT_MESSAGES.list

const BADGE_COLORS = {
  ok: 'green',
  warn: 'yellow',
  err: 'red',
  info: 'blue',
  muted: 'default',
} as const satisfies Record<CmsTone, string>

/**
 * One project opened from the list: its slab, its place in the order, its
 * languages and checks, whether the site shows it, and the way to its
 * editor. Moving and hiding change the draft; "Pubblica le modifiche" puts
 * them live. Only a project never published can be deleted.
 */
export function ProjectPanel({
  isOpen = true,
  row,
  rows,
  mark,
  isReorderEnabled,
  onClose,
  onRemove,
  removeRef,
}: {
  isOpen?: boolean
  row: ProjectRow
  /** The whole list, whose order the moves change. */
  rows: readonly ProjectRow[]
  mark: string
  /** Off while a filter hides some rows: the order is the whole list's. */
  isReorderEnabled: boolean
  onClose: () => void
  /** Asks to delete the project; the confirmation is the page's. */
  onRemove: () => void
  /** The «Elimina» button: a cancelled removal gives it the focus back. */
  removeRef?: Ref<HTMLButtonElement>
}) {
  const { problem, move, changeVisibility } = useProjectRowChanges(row)
  const index = rows.findIndex((entry) => entry.key === row.key)
  const title = toRowTitle(row)
  const status = toRowStatus(row)

  return (
    <CmsPanel
      isOpen={isOpen}
      itemKey={row.key}
      title={title}
      description={`${CMS_PROJECT_MESSAGES.kinds[row.kind]} · ${toRowPeriod(row)}`}
      badge={<Token color={BADGE_COLORS[status.tone]} label={status.label} />}
      onClose={onClose}
      footer={
        <>
          {row.publication === 'draft' && (
            <Button
              ref={removeRef ?? null}
              size="lg"
              label={LIST_COPY.removeShort}
              aria-label={LIST_COPY.remove(title)}
              onClick={onRemove}
            />
          )}
          <Button
            size="lg"
            variant="primary"
            className="flex-1"
            label={LIST_COPY.openEditor}
            href={`${CMS_PATHNAME}/progetti/${row.key}`}
          />
        </>
      }
    >
      <ProjectSlabPreview row={row} mark={mark} />
      <Grid columns={2} gap={3} className="grid-cols-2">
        <Button
          size="md"
          // The boards fade a move that has nowhere to go a little more.
          className="aria-disabled:opacity-45! disabled:opacity-45!"
          icon={<CmsIcon name="publish" />}
          label={LIST_COPY.up}
          aria-label={LIST_COPY.moveUp(title)}
          isDisabled={!isReorderEnabled || index <= 0}
          clickAction={() => move(-1)}
        />
        <Button
          size="md"
          className="aria-disabled:opacity-45! disabled:opacity-45!"
          icon={
            <HStack className="rotate-180">
              <CmsIcon name="publish" />
            </HStack>
          }
          label={LIST_COPY.down}
          aria-label={LIST_COPY.moveDown(title)}
          isDisabled={!isReorderEnabled || index >= rows.length - 1}
          clickAction={() => move(1)}
        />
      </Grid>
      {problem !== null && <CmsNotice tone="err">{problem}</CmsNotice>}
      <ProjectLocaleBars locales={row.locales} />
      <ProjectFindings projectKey={row.key} />
      <Switch
        label={LIST_COPY.visible}
        description={LIST_COPY.visibleHint}
        labelPosition="start"
        labelSpacing="spread"
        width="100%"
        value={!row.isHidden}
        changeAction={changeVisibility}
      />
    </CmsPanel>
  )
}
