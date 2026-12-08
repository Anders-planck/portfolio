import { Grid } from '@astryxdesign/core/Grid'
import { VStack } from '@astryxdesign/core/Stack'
import type { ReactNode } from 'react'

/**
 * The CMS editors' frame (cms-tema, cms-animazioni, cms-navigazione): a wide
 * column and a narrow one, 1.6 : 1, each a stack of cards. Under the large breakpoint the
 * columns stack, as in the mockups.
 */
export function CmsSplit({
  wide,
  narrow,
}: {
  wide: ReactNode
  narrow: ReactNode
}) {
  return (
    <Grid
      columns={1}
      gap={5}
      align="start"
      className="lg:grid-cols-(--cms-split-columns)"
    >
      <VStack gap={4}>{wide}</VStack>
      <VStack gap={4}>{narrow}</VStack>
    </Grid>
  )
}
