import { Banner } from '@astryxdesign/core/Banner'
import { Heading } from '@astryxdesign/core/Heading'
import { Section } from '@astryxdesign/core/Section'
import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'

import {
  milestoneListQueryOptions,
  type PercorsoEditorLimits,
} from '../../entities/percorso/percorso-query-options'
import { MilestoneList } from '../../features/milestone-editor/milestone-list'
import { CMS_PERCORSO_MESSAGES } from '../../shared/i18n/cms-percorso-messages'
import { MilestoneWorkspace } from './milestone-workspace'
import { useMilestoneChanges } from './use-milestone-changes'

const MILESTONES_COPY = CMS_PERCORSO_MESSAGES.milestones

/**
 * The steps of Percorso in the Profile page: the list in face order, with
 * keyboard moves and "add", and the editor of the step being opened.
 */
export function CmsMilestonesSection({
  limits,
}: {
  limits: PercorsoEditorLimits
}) {
  const rows = useQuery(milestoneListQueryOptions())
  const [selectedKey, setSelectedKey] = useState<string | null>(null)

  const { announcement, failure, moveMilestone, addMilestone } =
    useMilestoneChanges({
      onMoveStart: () => {
        setSelectedKey(null)
      },
      onAdded: setSelectedKey,
    })

  return (
    <Section>
      <VStack gap={4}>
        <Heading level={2}>{MILESTONES_COPY.section}</Heading>
        <Text type="supporting">{MILESTONES_COPY.description}</Text>
        {rows.isPending && (
          <Text type="body" role="status">
            {MILESTONES_COPY.loading}
          </Text>
        )}
        {rows.isError && (
          <Banner status="error" title={MILESTONES_COPY.errorTitle} />
        )}
        {failure !== null && <Banner status="error" title={failure} />}
        {rows.isSuccess && (
          <MilestoneList
            rows={rows.data}
            selectedKey={selectedKey}
            canAdd={rows.data.length < limits.maxMilestones}
            announcement={announcement}
            onSelect={setSelectedKey}
            onMove={(rowIndex, step) => {
              void moveMilestone(rows.data, rowIndex, step)
            }}
            onAdd={() => {
              void addMilestone(rows.data.length)
            }}
          />
        )}
        {selectedKey !== null && (
          <MilestoneWorkspace
            key={selectedKey}
            milestoneKey={selectedKey}
            limits={limits}
            onClose={() => {
              setSelectedKey(null)
            }}
          />
        )}
      </VStack>
    </Section>
  )
}
