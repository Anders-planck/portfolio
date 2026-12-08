import { Table } from '@astryxdesign/core/Table'
import { Text } from '@astryxdesign/core/Text'

import type { MotionFields } from '../../entities/appearance/appearance-draft'
import { toMotionTokens } from '../../entities/appearance/to-motion-tokens'
import { CMS_MOTION_MESSAGES } from '../../shared/i18n/cms-site-messages'

const COPY = CMS_MOTION_MESSAGES

/**
 * The Astryx motion tokens for the tempo and character being set, with where
 * the site uses each, so a knob shows what it does to the whole site.
 */
export function MotionTokensTable({ motion }: { motion: MotionFields }) {
  return (
    <Table
      data={toMotionTokens(motion).map(({ token, value, use }) => ({
        token,
        value,
        use,
      }))}
      idKey="token"
      columns={[
        {
          key: 'token',
          header: COPY.tokenColumn,
          renderCell: (row) => <Text type="code">{row.token}</Text>,
        },
        {
          key: 'value',
          header: COPY.tokenValueColumn(motion.tempo),
          renderCell: (row) => <Text type="code">{row.value}</Text>,
        },
        {
          key: 'use',
          header: COPY.tokenUseColumn,
          renderCell: (row) => <Text>{row.use}</Text>,
        },
      ]}
    />
  )
}
