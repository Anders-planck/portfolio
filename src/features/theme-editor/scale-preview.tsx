import { Grid } from '@astryxdesign/core/Grid'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'

import { CMS_THEME_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { typeScale } from './type-scale'

const COPY = CMS_THEME_MESSAGES

/** The steps from this one up are set in bold, the way the site sets its headings. */
const BOLD_STEPS = new Set(['5xl', '4xl', '3xl', 'xl'])

/**
 * The text scale the base and the ratio produce, one row per step in its own
 * size, so a change shows before it is published. The size is the owner's
 * value, so it cannot be a theme token and is set on the sample alone.
 */
export function ScalePreview({
  basePx,
  ratio,
}: {
  basePx: number
  ratio: number
}) {
  return (
    <VStack gap={2}>
      {typeScale(basePx, ratio).map(({ step, rem, role }) => (
        <Grid key={step} columns={4} gap={4}>
          <Text type="code" as="span">
            {step}
          </Text>
          <Text type="code" as="span">
            {rem}
          </Text>
          <Text
            as="span"
            weight={BOLD_STEPS.has(step) ? 'bold' : 'normal'}
            style={{ fontSize: rem }}
            className="col-span-2 truncate"
          >
            {role}
          </Text>
        </Grid>
      ))}
      <Text type="supporting" as="p">
        {COPY.scaleNote}
      </Text>
    </VStack>
  )
}
