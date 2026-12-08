import { Table } from '@astryxdesign/core/Table'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'

import type {
  AppearanceLimits,
  MotionFields,
} from '../../entities/appearance/appearance-draft'
import { CMS_MOTION_MESSAGES } from '../../shared/i18n/cms-site-messages'

const COPY = CMS_MOTION_MESSAGES

type Place = keyof MotionFields['cursorLabels']

interface Row {
  key: string
  where: string
  /** Set for the places that have a label of their own. */
  place?: Place
  diameter: string
}

/**
 * Where the cursor ring grows and what it says there: the ring and link
 * rows have no word, the slab, note and Block rows take the owner's, which
 * is the same in every language (empty keeps the site's translated word).
 */
export function CursorLabelsTable({
  motion,
  limits,
  onChange,
}: {
  motion: MotionFields
  limits: AppearanceLimits
  onChange: (labels: MotionFields['cursorLabels']) => void
}) {
  const { cursor, cursorLabels } = motion
  const label = COPY.pxValue(cursor.labelDiameterPx)
  const rows: Row[] = [
    {
      key: 'ring',
      where: COPY.cursorWhereText,
      diameter: COPY.cursorRingDiameter(cursor.ringDiameterPx),
    },
    {
      key: 'link',
      where: COPY.cursorWhereLink,
      diameter: COPY.pxValue(cursor.linkDiameterPx),
    },
    {
      key: 'slab',
      where: COPY.cursorWhereSlab,
      place: 'slab',
      diameter: label,
    },
    {
      key: 'note',
      where: COPY.cursorWhereNote,
      place: 'note',
      diameter: label,
    },
    {
      key: 'block',
      where: COPY.cursorWhereBlock,
      place: 'block',
      diameter: label,
    },
  ]
  return (
    <Table
      data={rows.map(({ key, where, place, diameter }) => ({
        key,
        where,
        place: place ?? '',
        diameter,
      }))}
      idKey="key"
      columns={[
        {
          key: 'where',
          header: COPY.cursorWhereColumn,
          renderCell: (row) => <Text>{row.where}</Text>,
        },
        {
          key: 'label',
          header: COPY.cursorLabelColumn,
          renderCell: (row) => {
            const place = rows.find(({ key }) => key === row.key)?.place
            return place === undefined ? (
              <Text color="secondary">—</Text>
            ) : (
              <TextInput
                label={COPY.cursorLabelFor(row.where)}
                isLabelHidden
                value={cursorLabels[place]}
                onChange={(value) => {
                  onChange({
                    ...cursorLabels,
                    [place]: value.slice(0, limits.cursorLabelLength.max),
                  })
                }}
              />
            )
          },
        },
        {
          key: 'diameter',
          header: COPY.cursorDiameterColumn,
          renderCell: (row) => <Text type="code">{row.diameter}</Text>,
        },
      ]}
    />
  )
}
