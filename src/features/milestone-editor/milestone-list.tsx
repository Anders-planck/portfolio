import { Button } from '@astryxdesign/core/Button'
import { Center } from '@astryxdesign/core/Center'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { StatusDot } from '@astryxdesign/core/StatusDot'
import { Text } from '@astryxdesign/core/Text'
import type { ReactNode } from 'react'

import { toMilestonePeriodText } from '../../entities/milestone/to-milestone-period-text'
import type { MilestoneRow } from '../../entities/percorso/percorso-query-options'
import { PROJECT_COLOR_CLASSES } from '../../entities/project/project-color'
import { CMS_PERCORSO_MESSAGES } from '../../shared/i18n/cms-percorso-messages'
import { CmsIcon } from '../../shared/ui/cms/cms-icon'
import { CmsList, CmsRow } from '../../shared/ui/cms/cms-list'
import { CMS_UI_MESSAGES } from '../../shared/ui/cms/cms-ui-messages'

const LIST_COPY = CMS_PERCORSO_MESSAGES.milestones

/** The colour of each face of the Block, as the board draws the squares. */
/** The faces' colours, with the number as dark as the boards write it. */
const FACE_CLASSES: readonly [string, string, string, string] = [
  PROJECT_COLOR_CLASSES.surface,
  'bg-blue-subtle text-on-info-muted',
  PROJECT_COLOR_CLASSES.yellow,
  // No token is the boards' dark teal: the nearest one, darkened.
  'bg-teal-subtle text-cyan-vivid *:brightness-85',
]

/**
 * The page's header and the steps of the career path in face order, each
 * opening its editor, and "add". `announcement` says where the last move
 * put a step.
 */
export function MilestoneList({
  rows,
  headerRow,
  selectedKey,
  changedKeys,
  canAdd,
  announcement,
  onSelect,
  onAdd,
}: {
  rows: readonly MilestoneRow[]
  /** The row of Percorso's header, first in the same list. */
  headerRow: ReactNode
  selectedKey: string | null
  /** The steps whose draft differs from the site. */
  changedKeys: ReadonlySet<string>
  canAdd: boolean
  announcement: string
  onSelect: (key: string) => void
  onAdd: () => void
}) {
  return (
    <VStack as="section" gap={3}>
      <HStack justify="between" align="center" gap={2}>
        <Heading level={3} accessibilityLevel={2}>
          {LIST_COPY.section}
        </Heading>
        <Button
          size="sm"
          icon={
            // 14px in a small button, as the boards draw it.
            <Center className="*:size-3.5">
              <CmsIcon name="plus" />
            </Center>
          }
          label={LIST_COPY.add}
          className="gap-1.75 pl-2.25"
          isDisabled={!canAdd}
          onClick={onAdd}
        />
      </HStack>
      <CmsList label={LIST_COPY.listLabel}>
        {headerRow}
        {rows.map((row) => (
          <CmsRow
            key={row.key}
            lead={<FaceMark faceNumber={row.faceNumber} />}
            title={
              <>
                {row.title === '' ? LIST_COPY.untitled : row.title}
                {changedKeys.has(row.key) && (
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
            description={toMilestonePeriodText(row, 'it', LIST_COPY.ongoing)}
            meta={
              // In a line of body text, where the boards set it.
              <Text type="body" as="div">
                <Text type="supporting" size="xsm" color="secondary">
                  {LIST_COPY.faceBadge(String(row.faceNumber))}
                </Text>
              </Text>
            }
            isSelected={row.key === selectedKey}
            onClick={() => {
              onSelect(row.key)
            }}
          />
        ))}
      </CmsList>
      {rows.length === 0 && <Text type="body">{LIST_COPY.empty}</Text>}
      {!canAdd && <Text type="supporting">{LIST_COPY.limitReached}</Text>}
      <Text type="supporting" role="status" className="empty:absolute">
        {announcement}
      </Text>
    </VStack>
  )
}

function FaceMark({ faceNumber }: { faceNumber: number }) {
  return (
    <Center
      aria-hidden
      className={`border-black/10 size-10 rounded-md border ${FACE_CLASSES[faceNumber - 1] ?? FACE_CLASSES[0]}`}
    >
      <Text type="body" size="xsm" weight="semibold" color="inherit">
        {String(faceNumber)}
      </Text>
    </Center>
  )
}
