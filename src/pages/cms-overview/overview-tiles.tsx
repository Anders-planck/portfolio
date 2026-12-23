import { Grid } from '@astryxdesign/core/Grid'
import { Link } from '@astryxdesign/core/Link'
import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import { CMS_AUDIT_MESSAGES } from '../../shared/i18n/cms-audit-messages'
import { CMS_PATHNAME } from '../../shared/router/is-cms-pathname'
import {
  useIsNarrowCms,
  useIsPhoneCms,
} from '../../shared/ui/cms/use-cms-viewport'
import type { Overview } from './overview-page'

const COPY = CMS_AUDIT_MESSAGES.overview.tiles

interface Tile {
  slug: string
  name: string
  figure: string
  detail: string
  detailClass?: string
  figureClass?: string
}

function toChecksTile({
  blockCount,
  warnCount,
}: Overview['draftChecks']): Tile {
  const tile = { slug: 'regole', name: COPY.checks }
  if (blockCount === 0 && warnCount === 0) {
    return { ...tile, figure: COPY.blocks(0), detail: COPY.clean }
  }
  // Warnings alone do not block: their own figure, in their colour.
  if (blockCount === 0) {
    return {
      ...tile,
      figure: COPY.warnings(warnCount),
      figureClass: 'text-warning',
      detail: COPY.noBlocks,
    }
  }
  return {
    ...tile,
    figure: COPY.blocks(blockCount),
    detail: warnCount === 0 ? '' : COPY.warns(warnCount),
    detailClass: 'text-error',
  }
}

/** The sources that need a look, for this tile and the card beside the lists. */
export function countSourceProblems({
  failingCount,
  expiredCount,
  awaitingCount,
}: Overview['sources']) {
  return failingCount + expiredCount + awaitingCount
}

function toTiles(overview: Overview): Tile[] {
  const { drafts, draftChecks, sources, ai } = overview
  const problems = countSourceProblems(sources)
  return [
    {
      slug: 'pubblica',
      name: COPY.drafts,
      figure: String(drafts.total),
      detail: COPY.documents(drafts.total, drafts.newCount),
    },
    toChecksTile(draftChecks),
    {
      slug: 'fonti',
      name: COPY.sources,
      figure: COPY.healthy(sources.total - problems, sources.total),
      detail:
        problems === 0
          ? CMS_AUDIT_MESSAGES.overview.sources.healthy
          : CMS_AUDIT_MESSAGES.overview.sources.problems(String(problems)),
      ...(problems === 0 ? {} : { detailClass: 'text-warning' }),
    },
    {
      slug: 'traduzioni',
      name: COPY.proposals,
      figure: String(ai.pendingCount),
      detail: COPY.toReview,
    },
  ]
}

/** The four figures at the top, each leading to its screen. */
export function OverviewTiles({ overview }: { overview: Overview }) {
  const isPhone = useIsPhoneCms()
  const isNarrow = useIsNarrowCms()
  // Between the phone and 1100px four tiles share little width.
  const size =
    isNarrow && !isPhone ? 'text-(length:--cms-figure-narrow-size)' : ''
  return (
    <Grid gap={3} columns={isPhone ? 2 : 4}>
      {toTiles(overview).map((tile) => (
        <Link
          key={tile.slug}
          href={`${CMS_PATHNAME}/${tile.slug}`}
          hasUnderline={false}
          color="secondary"
          className="border-border block rounded-lg border px-4 py-3.5"
        >
          <VStack as="span" gap={0.5}>
            {tile.name}
            <Text
              type="display-3"
              color="inherit"
              className={`tracking-(--cms-figure-tracking) ${tile.figureClass ?? 'text-primary'} ${size}`}
            >
              {tile.figure}
            </Text>
            <Text
              type="body"
              size="xsm"
              color="inherit"
              className={tile.detailClass ?? ''}
            >
              {tile.detail}
            </Text>
          </VStack>
        </Link>
      ))}
    </Grid>
  )
}
