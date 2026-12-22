import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
} from '@astryxdesign/core/Table'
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
    <Table dividers="none">
      <TableHeader>
        <TableRow isHeaderRow>
          <TableHeaderCell scope="col">{COPY.tokenColumn}</TableHeaderCell>
          <TableHeaderCell scope="col">
            {COPY.tokenValueColumn(motion.tempo)}
          </TableHeaderCell>
          <TableHeaderCell scope="col">{COPY.tokenUseColumn}</TableHeaderCell>
        </TableRow>
      </TableHeader>
      <TableBody>
        {toMotionTokens(motion).map(({ token, value, use }) => (
          <TableRow key={token}>
            <TableCell>
              <Text type="code">{token}</Text>
            </TableCell>
            <TableCell>
              <Text type="code">{value}</Text>
            </TableCell>
            <TableCell>
              <Text>{use}</Text>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
