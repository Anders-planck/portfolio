import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
} from '@astryxdesign/core/Table'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { useState } from 'react'

import type {
  AppearanceLimits,
  MotionFields,
} from '../../entities/appearance/appearance-draft'
import { toWideCursorDiameterPx } from '../../entities/appearance/to-wide-cursor-diameter-px'
import { CMS_MOTION_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { DEFAULT_LOCALE } from '../../shared/i18n/locale'
import { toMessagesFromLocale } from '../../shared/i18n/to-messages-from-locale'

const COPY = CMS_MOTION_MESSAGES
const SITE = toMessagesFromLocale(DEFAULT_LOCALE)

type Place = keyof MotionFields['cursorLabels']

/** The site's own words, shown where the owner has set none. */
const SITE_WORDS: Record<Place, string> = {
  slab: SITE.immersive.slabCursorLabel,
  note: SITE.notes.readCursor,
  block: SITE.immersive.blockCursorLabel,
}

interface Row {
  where: string
  /** Set for the places that have a label of their own. */
  place?: Place
  diameter: string
}

/**
 * Where the cursor ring grows and what it says there: the ring and link
 * rows have no word, the slab, note and Block rows take the owner's, which
 * is the same in every language. Until one is set the input shows the site's
 * own word, and typing that word back stores none, so it stays translated.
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
  // What the inputs show: an emptied one stays empty while it is retyped.
  const [words, setWords] = useState(() => ({
    slab: cursorLabels.slab || SITE_WORDS.slab,
    note: cursorLabels.note || SITE_WORDS.note,
    block: cursorLabels.block || SITE_WORDS.block,
  }))
  const label = COPY.pxValue(cursor.labelDiameterPx)
  const rows: Row[] = [
    {
      where: COPY.cursorWhereText,
      diameter: COPY.cursorRingDiameter(cursor.ringDiameterPx),
    },
    {
      where: COPY.cursorWhereLink,
      diameter: COPY.pxValue(cursor.linkDiameterPx),
    },
    {
      where: COPY.cursorWhereSlab,
      place: 'slab',
      diameter: COPY.pxValue(toWideCursorDiameterPx(cursor.labelDiameterPx)),
    },
    { where: COPY.cursorWhereNote, place: 'note', diameter: label },
    { where: COPY.cursorWhereBlock, place: 'block', diameter: label },
  ]
  const type = (place: Place, value: string) => {
    const word = value.slice(0, limits.cursorLabelLength.max)
    setWords({ ...words, [place]: word })
    onChange({
      ...cursorLabels,
      [place]: word === SITE_WORDS[place] ? '' : word,
    })
  }
  return (
    <Table dividers="none">
      <TableHeader>
        <TableRow isHeaderRow>
          <TableHeaderCell scope="col">
            {COPY.cursorWhereColumn}
          </TableHeaderCell>
          <TableHeaderCell scope="col">
            {COPY.cursorLabelColumn}
          </TableHeaderCell>
          <TableHeaderCell scope="col">
            {COPY.cursorDiameterColumn}
          </TableHeaderCell>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map(({ where, place, diameter }) => (
          <TableRow key={where}>
            <TableCell>
              <Text>{where}</Text>
            </TableCell>
            <TableCell>
              {place === undefined ? (
                <Text>—</Text>
              ) : (
                <TextInput
                  label={COPY.cursorLabelFor(where)}
                  isLabelHidden
                  // As the mockup's input: the column, not the input, sets
                  // its width, whatever a platform's native width is.
                  containerClassName="[&_input]:w-full"
                  value={words[place]}
                  onChange={(value) => {
                    type(place, value)
                  }}
                />
              )}
            </TableCell>
            <TableCell>
              <Text>{diameter}</Text>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
