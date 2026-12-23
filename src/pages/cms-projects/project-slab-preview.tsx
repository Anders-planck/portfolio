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
      className={`h-37.5 shrink-0 rounded-lg border border-black/10 p-4 ${PROJECT_COLOR_CLASSES[row.colorToken]}`}
    >
      <HStack justify="between">
        {[mark, String(row.startedOn.year)].map((text, index) => (
          <Text
            key={index}
            type="supporting"
            size="xsm"
            weight="semibold"
            color="inherit"
          >
            {text}
          </Text>
        ))}
      </HStack>
      {/* The proof sits on a body line, as the slab's does on the board. */}
      <Text type="body" color="inherit" display="block">
        <Text
          type="large"
          display="block"
          weight="semibold"
          color="inherit"
          className="text-slab-preview leading-layer"
        >
          {toRowTitle(row)}
        </Text>
        <Text type="supporting" size="xsm" color="inherit">
          {toRowProof(row)}
        </Text>
      </Text>
    </VStack>
  )
}
