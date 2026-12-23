import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

export interface SourceFact {
  term: string
  value: string
  /** A package, a repo or a text code: set in the code face. */
  isCode?: boolean
}

/** Term and value pairs of a panel, the terms in one column. */
export function SourceFacts({
  facts,
  isNarrow = false,
}: {
  facts: readonly SourceFact[]
  /** The terms column of the board's aside notes: 96px instead of 128. */
  isNarrow?: boolean
}) {
  return (
    <VStack className="gap-2">
      {facts.map(({ term, value, isCode = false }) => (
        <HStack key={term} className="gap-3" align="start">
          <HStack className={`shrink-0 ${isNarrow ? 'w-24' : 'w-32'}`}>
            <Text color="secondary">{term}</Text>
          </HStack>
          <HStack className="min-w-0 flex-1">
            <Text
              {...(isCode ? { type: 'code' } : { weight: 'medium' })}
              wordBreak="break-all"
            >
              {value}
            </Text>
          </HStack>
        </HStack>
      ))}
    </VStack>
  )
}
