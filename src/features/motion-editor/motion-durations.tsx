import { Grid } from '@astryxdesign/core/Grid'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import type { MotionFields } from '../../entities/appearance/appearance-draft'
import { toMotionTokens } from '../../entities/appearance/to-motion-tokens'
import { CMS_MOTION_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { CmsList } from '../../shared/ui/cms/cms-list'

const COPY = CMS_MOTION_MESSAGES

/**
 * What the two knobs give the whole site: the Astryx motion tokens with where
 * each is used; a duration also as a bar against the longest.
 */
export function MotionDurations({ motion }: { motion: MotionFields }) {
  const tokens = toMotionTokens(motion).map((row) => ({
    ...row,
    // A curve has no length to draw.
    ms: row.value.endsWith('ms') ? Number.parseInt(row.value, 10) : undefined,
  }))
  const longest = Math.max(...tokens.map(({ ms }) => ms ?? 0))
  return (
    <CmsList label={COPY.durationsSection}>
      {tokens.map(({ token, value, use, ms }) => (
        <HStack
          as="li"
          key={token}
          className="bg-surface min-h-12.5 px-3.5 py-2.25"
        >
          <Grid
            align="center"
            className="gap-3.5 w-full grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto]"
          >
            <VStack>
              <Text weight="semibold">{use}</Text>
              {/* The boards' own small mono, a size the theme has no step for. */}
              <Text
                type="code"
                color="secondary"
                display="block"
                style={{ fontSize: 11.5, lineHeight: 1.4 }}
              >
                {token}
              </Text>
              {/* A curve is too long for the figures' column on a phone. */}
              {ms === undefined && (
                <Text type="code" size="xsm">
                  {value}
                </Text>
              )}
            </VStack>
            {ms !== undefined && (
              <>
                {/* The boards' bar; the figure beside it says the value. */}
                <VStack
                  aria-hidden
                  className="h-1.5 overflow-hidden rounded-full bg-(--color-border-emphasized)"
                >
                  <VStack
                    className="bg-accent h-full"
                    style={{ width: `${String((ms / longest) * 100)}%` }}
                  />
                </VStack>
                <Text type="code" className="min-w-15 text-right">
                  {COPY.msValue(ms)}
                </Text>
              </>
            )}
          </Grid>
        </HStack>
      ))}
    </CmsList>
  )
}
