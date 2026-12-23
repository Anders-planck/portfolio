import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import { PROJECT_COLOR_CLASSES } from '../../entities/project/project-color'
import type { ProjectRow } from '../../entities/project/project-draft'
import { toRowProof, toRowTitle } from './project-row-facts'

/** How the project's slab reads in Lavori: number, year, title and proof. */
export function ProjectSlabPreview({
  row,
  mark,
}: {
  row: ProjectRow
  mark: string
}) {
  return (
    <VStack
      justify="between"
      className={`border-border h-37.5 shrink-0 rounded-lg border p-4 ${PROJECT_COLOR_CLASSES[row.colorToken]}`}
    >
      <HStack justify="between">
        {[mark, String(row.startedOn.year)].map((text, index) => (
          <Text key={index} type="supporting" weight="semibold" color="inherit">
            {text}
          </Text>
        ))}
      </HStack>
      <VStack>
        <Text
          type="large"
          weight="semibold"
          color="inherit"
          className="text-xl leading-tight"
        >
          {toRowTitle(row)}
        </Text>
        <Text type="supporting" color="inherit">
          {toRowProof(row)}
        </Text>
      </VStack>
    </VStack>
  )
}
