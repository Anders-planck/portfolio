import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { ReactNode } from 'react'

import { useListRowIds } from './use-list-row-ids'

/**
 * A list the owner adds to and removes from, one row of inputs per item
 * (the project's numbers, architecture steps and limits). Each change hands
 * back the whole list; `maxItems` hides "add" once the list is full (the
 * same limit the draft save enforces).
 */
export function ListEditor<Item>({
  title,
  description,
  items,
  maxItems,
  emptyText,
  addLabel,
  toRemoveLabel,
  createItem,
  renderRow,
  onChange,
}: {
  title: string
  description?: string
  items: readonly Item[]
  maxItems: number
  emptyText: string
  addLabel: string
  toRemoveLabel: (item: Item) => string
  createItem: () => Item
  renderRow: (item: Item, replaceItem: (item: Item) => void) => ReactNode
  onChange: (items: Item[]) => void
}) {
  const { rowIds, addRowId, removeRowId } = useListRowIds(items.length)
  return (
    <VStack gap={3}>
      <Heading level={3}>{title}</Heading>
      {description !== undefined && (
        <Text type="supporting" color="secondary">
          {description}
        </Text>
      )}
      {items.length === 0 && <Text type="body">{emptyText}</Text>}
      {items.map((item, itemIndex) => (
        <HStack key={rowIds[itemIndex]} gap={2} align="end">
          <VStack gap={2}>
            {renderRow(item, (replacement) => {
              onChange(
                items.map((current, at) =>
                  at === itemIndex ? replacement : current,
                ),
              )
            })}
          </VStack>
          <Button
            size="sm"
            variant="destructive"
            label={toRemoveLabel(item)}
            onClick={() => {
              removeRowId(itemIndex)
              onChange(items.filter((_, at) => at !== itemIndex))
            }}
          />
        </HStack>
      ))}
      {items.length < maxItems && (
        <Button
          label={addLabel}
          onClick={() => {
            addRowId()
            onChange([...items, createItem()])
          }}
        />
      )}
    </VStack>
  )
}
