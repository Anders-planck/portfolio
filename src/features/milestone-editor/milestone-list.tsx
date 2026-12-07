import { Button } from '@astryxdesign/core/Button'
import { List, ListItem } from '@astryxdesign/core/List'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import { toMilestonePeriodText } from '../../entities/milestone/to-milestone-period-text'
import type { MilestoneRow } from '../../entities/percorso/percorso-query-options'
import { CMS_PERCORSO_MESSAGES } from '../../shared/i18n/cms-percorso-messages'

const LIST_COPY = CMS_PERCORSO_MESSAGES.milestones

/**
 * The steps of the career path in face order, each with buttons that move it
 * one place up or down (the keyboard reorder of resolution 18: the step
 * swaps faces with its neighbour) and one that opens it for editing.
 * `canMove` is false while the open step has an unsaved edit.
 * `announcement` says where the last move put a step.
 */
export function MilestoneList({
  rows,
  selectedKey,
  canAdd,
  canMove,
  announcement,
  onSelect,
  onMove,
  onAdd,
}: {
  rows: readonly MilestoneRow[]
  selectedKey: string | null
  canAdd: boolean
  canMove: boolean
  announcement: string
  onSelect: (key: string) => void
  onMove: (rowIndex: number, step: -1 | 1) => void
  onAdd: () => void
}) {
  return (
    <VStack gap={4}>
      <Text type="supporting" role="status">
        {announcement}
      </Text>
      {rows.length === 0 && <Text type="body">{LIST_COPY.empty}</Text>}
      <List hasDividers aria-label={LIST_COPY.listLabel}>
        {rows.map((row, rowIndex) => {
          const name = row.title === '' ? LIST_COPY.untitled : row.title
          return (
            <ListItem
              key={row.key}
              isSelected={row.key === selectedKey}
              label={name}
              startContent={
                <Text type="code">
                  {LIST_COPY.faceBadge(String(row.faceNumber))}
                </Text>
              }
              description={toMilestonePeriodText(row, 'it', LIST_COPY.ongoing)}
              endContent={
                <HStack gap={2}>
                  <Button
                    size="sm"
                    label={LIST_COPY.edit(name)}
                    onClick={() => {
                      onSelect(row.key)
                    }}
                  />
                  <Button
                    size="sm"
                    label={LIST_COPY.moveUp(name)}
                    isDisabled={!canMove || rowIndex === 0}
                    onClick={() => {
                      onMove(rowIndex, -1)
                    }}
                  />
                  <Button
                    size="sm"
                    label={LIST_COPY.moveDown(name)}
                    isDisabled={!canMove || rowIndex === rows.length - 1}
                    onClick={() => {
                      onMove(rowIndex, 1)
                    }}
                  />
                </HStack>
              }
            />
          )
        })}
      </List>
      <HStack gap={3} align="center">
        <Button label={LIST_COPY.add} isDisabled={!canAdd} onClick={onAdd} />
        {!canAdd && <Text type="supporting">{LIST_COPY.limitReached}</Text>}
      </HStack>
    </VStack>
  )
}
