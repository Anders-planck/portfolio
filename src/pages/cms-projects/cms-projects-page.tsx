import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Heading } from '@astryxdesign/core/Heading'
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useMutation } from 'convex/react'
import { useRef, useState } from 'react'

import { api } from '../../../convex/_generated/api'
import { projectRowsQueryOptions } from '../../entities/project/project-draft'
import {
  findChoice,
  PROJECT_KINDS,
} from '../../entities/project/project-options'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import { CMS_PATHNAME } from '../../shared/router/is-cms-pathname'
import {
  filterRowsByKind,
  type KindFilter,
  toKindsOfRows,
} from './project-rows'
import { ProjectsTable } from './projects-table'
import { PublishProjectsButton } from './publish-projects-button'

const LIST_COPY = CMS_PROJECT_MESSAGES.list

/** `/cms/progetti`: every project with where it stands, and "Nuovo progetto". */
export function CmsProjectsPage() {
  const rows = useQuery(projectRowsQueryOptions())
  const [filter, setFilter] = useState<KindFilter>('all')

  return (
    <VStack gap={6}>
      <HStack gap={4} align="center" justify="between" wrap="wrap">
        <VStack gap={2}>
          <Heading level={1}>{LIST_COPY.title}</Heading>
          <Text type="body" as="p">
            {LIST_COPY.description}
          </Text>
        </VStack>
        <CreateProjectButton />
      </HStack>
      {rows.isPending && (
        <Text type="body" role="status">
          {LIST_COPY.loading}
        </Text>
      )}
      {rows.isError && <Banner status="error" title={LIST_COPY.errorTitle} />}
      {rows.isSuccess && rows.data.length === 0 && (
        <EmptyState title={LIST_COPY.emptyTitle} headingLevel={2} />
      )}
      {rows.isSuccess && rows.data.length > 0 && (
        <VStack gap={4}>
          <HStack gap={4} align="start" justify="between" wrap="wrap">
            <KindFilterControl
              kinds={toKindsOfRows(rows.data, PROJECT_KINDS)}
              filter={filter}
              onFilterChange={setFilter}
            />
            <PublishProjectsButton rows={rows.data} />
          </HStack>
          <ProjectsTable
            rows={filterRowsByKind(rows.data, filter)}
            allRows={rows.data}
          />
          <Text type="supporting" color="secondary">
            {LIST_COPY.homeNote}
          </Text>
        </VStack>
      )}
    </VStack>
  )
}

function KindFilterControl({
  kinds,
  filter,
  onFilterChange,
}: {
  kinds: readonly (typeof PROJECT_KINDS)[number][]
  filter: KindFilter
  onFilterChange: (filter: KindFilter) => void
}) {
  // A kind whose last project went away while open counts as all.
  const activeFilter =
    filter === 'all' || kinds.includes(filter) ? filter : 'all'
  return (
    <SegmentedControl
      label={LIST_COPY.kindFilterLabel}
      value={activeFilter}
      onChange={(value) => {
        onFilterChange(findChoice(kinds, value) ?? 'all')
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
  )
}

/** Why "Nuovo progetto" opened nothing: the answer was lost, or the limit is hit. */
type CreateProblem = 'failed' | 'limit-reached'

/**
 * Creates an empty project and opens its editor. The key is kept until the
 * create is confirmed, so a retry after a lost answer is the same project.
 */
function CreateProjectButton() {
  const createProject = useMutation(api.projects.createProject)
  const navigate = useNavigate()
  const pendingKey = useRef<string | null>(null)
  const [problem, setProblem] = useState<CreateProblem | null>(null)

  const createAndOpen = async () => {
    // A project's key is its address, so it is a short readable token.
    const key = (pendingKey.current ??= `p-${crypto.randomUUID().slice(0, 8)}`)
    try {
      const creation = await createProject({ key })
      pendingKey.current = null
      if (creation.kind === 'limit-reached') {
        setProblem('limit-reached')
        return
      }
      await navigate({ to: `${CMS_PATHNAME}/progetti/${key}` })
    } catch {
      setProblem('failed')
    }
  }

  return (
    <VStack gap={2}>
      <Button
        variant="primary"
        label={LIST_COPY.create}
        clickAction={createAndOpen}
      />
      {problem !== null && (
        <Banner
          status="error"
          title={
            problem === 'failed'
              ? LIST_COPY.createFailed
              : LIST_COPY.limitReached
          }
        />
      )}
    </VStack>
  )
}
