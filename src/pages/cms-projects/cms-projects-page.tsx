import { Button } from '@astryxdesign/core/Button'
import { Link } from '@astryxdesign/core/Link'
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl'
import { HStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { useQuery } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'

import {
  type ProjectRow,
  projectRowsQueryOptions,
} from '../../entities/project/project-draft'
import {
  findChoice,
  PROJECT_KINDS,
} from '../../entities/project/project-options'
import { PublishOutcomeBanner } from '../../entities/release/publish-outcome-banner'
import { usePublishSelection } from '../../entities/release/use-publish-selection'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import { CMS_PATHNAME } from '../../shared/router/is-cms-pathname'
import { CmsIcon } from '../../shared/ui/cms/cms-icon'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { CmsPageHeader } from '../../shared/ui/cms/cms-page-header'
import { CmsEmpty, CmsLoading } from '../../shared/ui/cms/cms-states'
import { toSlabNumber } from '../../widgets/project-editor/slab-fields'
import { ProjectPanel } from './project-panel'
import { toRowTitle } from './project-row-facts'
import {
  filterRowsByKind,
  type KindFilter,
  toKindsOfRows,
} from './project-rows'
import { ProjectsList } from './projects-list'
import {
  LeftOutProjects,
  PublishProjectsButton,
} from './publish-projects-button'
import { RemoveProjectDialog } from './remove-project-dialog'
import { useCreateProject } from './use-create-project'

const LIST_COPY = CMS_PROJECT_MESSAGES.list

/**
 * `/cms/progetti`: every project as a row with where it stands, one open in
 * the panel, "Nuovo progetto" and the publish of what changed.
 */
export function CmsProjectsPage() {
  const rows = useQuery(projectRowsQueryOptions())
  const { publishState, publishSelection } = usePublishSelection()
  const { createAndOpen, problem } = useCreateProject()

  return (
    <>
      <CmsPageHeader
        title={LIST_COPY.title}
        description={LIST_COPY.description}
        actions={
          <>
            {/* On a phone two labels this long take a line each. */}
            {rows.data !== undefined && (
              <HStack className="min-w-fit *:flex-1">
                <PublishProjectsButton
                  rows={rows.data}
                  publishSelection={publishSelection}
                />
              </HStack>
            )}
            <HStack className="min-w-fit *:flex-1">
              <Button
                variant="primary"
                icon={<CmsIcon name="plus" />}
                label={LIST_COPY.create}
                clickAction={createAndOpen}
              />
            </HStack>
          </>
        }
      />
      {problem !== null && <CmsNotice tone="err">{problem}</CmsNotice>}
      <PublishOutcomeBanner publishState={publishState} />
      {rows.isPending && <CmsLoading />}
      {rows.isError && <CmsNotice tone="err">{LIST_COPY.errorTitle}</CmsNotice>}
      {rows.data?.length === 0 && <CmsEmpty title={LIST_COPY.emptyTitle} />}
      {rows.data !== undefined && rows.data.length > 0 && (
        <FilteredProjects rows={rows.data} />
      )}
    </>
  )
}

/** The kind filter, the rows it leaves, and the open one's panel. */
function FilteredProjects({ rows }: { rows: readonly ProjectRow[] }) {
  const [filter, setFilter] = useState<KindFilter>('all')
  const [openKey, setOpenKey] = useState<string | null>(null)
  // The confirmation takes the panel's place; cancelling brings it back.
  // `leaving` takes the confirmation away while the panel is still closed.
  const [removal, setRemoval] = useState<'asking' | 'leaving' | null>(null)
  const openedFrom = useRef<Element | null>(null)
  const removeButton = useRef<HTMLButtonElement>(null)
  // Where the focus goes once the open row is gone: a neighbour of it.
  const afterRemoval = useRef<HTMLElement | null>(null)
  const kinds = toKindsOfRows(rows, PROJECT_KINDS)
  // A kind whose last project went away while open counts as all.
  const activeFilter =
    filter === 'all' || kinds.includes(filter) ? filter : 'all'
  const shown = filterRowsByKind(rows, activeFilter)
  const open = rows.find((row) => row.key === openKey)

  return (
    <>
      <LeftOutProjects rows={rows} />
      {/* Six choices do not fit a phone: they scroll sideways. */}
      <HStack className="max-w-full shrink-0 overflow-x-auto">
        <SegmentedControl
          label={LIST_COPY.kindFilterLabel}
          className="w-max min-w-full"
          value={activeFilter}
          onChange={(value) => {
            setFilter(findChoice(kinds, value) ?? 'all')
          }}
        >
          <SegmentedControlItem value="all" label={LIST_COPY.allKinds} />
          {kinds.map((kind) => (
            <SegmentedControlItem
              key={kind}
              value={kind}
              label={CMS_PROJECT_MESSAGES.kinds[kind]}
            />
          ))}
        </SegmentedControl>
      </HStack>
      <ProjectsList
        rows={shown}
        openKey={removal === null ? openKey : null}
        onOpen={(key) => {
          openedFrom.current = document.activeElement
          setOpenKey(key)
        }}
      />
      <Text type="supporting" size="xsm" color="secondary">
        {`${LIST_COPY.homeNoteLead} `}
        <Link
          href={`${CMS_PATHNAME}/pagine`}
          size="xsm"
          hasUnderline
          className="inline whitespace-normal"
        >
          {LIST_COPY.homeNoteLink}
        </Link>
        .
      </Text>
      {open !== undefined && removal === 'asking' && (
        <RemoveProjectDialog
          projectKey={open.key}
          title={toRowTitle(open)}
          onClose={() => {
            // The phone sheet sends focus back to whatever holds it when it
            // reopens: that has to be its row, not the dialog's gone button.
            flushSync(() => {
              setRemoval('leaving')
            })
            if (openedFrom.current instanceof HTMLElement) {
              openedFrom.current.focus()
            }
            // Then back to the button that asked, in the reopened panel.
            flushSync(() => {
              setRemoval(null)
            })
            removeButton.current?.focus()
          }}
          onRemoved={() => {
            flushSync(() => {
              setRemoval(null)
              setOpenKey(null)
            })
            afterRemoval.current?.focus()
          }}
        />
      )}
      {/* Stays mounted under the confirmation, to remember its row. */}
      {open !== undefined && (
        <ProjectPanel
          isOpen={removal === null}
          removeRef={removeButton}
          row={open}
          rows={rows}
          mark={toSlabNumber(open.order)}
          isReorderEnabled={shown.length === rows.length}
          onClose={() => {
            setOpenKey(null)
          }}
          onRemove={() => {
            const item = openedFrom.current?.closest('li')
            const neighbour =
              item?.nextElementSibling ?? item?.previousElementSibling
            // With no other row the page's content takes it, never `body`.
            afterRemoval.current =
              neighbour?.querySelector('button') ??
              document.querySelector('main')
            setRemoval('asking')
          }}
        />
      )}
    </>
  )
}
