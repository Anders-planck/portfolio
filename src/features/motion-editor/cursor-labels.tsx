import { HStack, VStack } from '@astryxdesign/core/Stack'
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
import { CmsList } from '../../shared/ui/cms/cms-list'

const COPY = CMS_MOTION_MESSAGES
const SITE = toMessagesFromLocale(DEFAULT_LOCALE)

type Place = keyof MotionFields['cursorLabels']

/** The site's own words, shown where the owner has set none. */
export const SITE_WORDS: Record<Place, string> = {
  slab: SITE.immersive.slabCursorLabel,
  note: SITE.notes.readCursor,
  block: SITE.immersive.blockCursorLabel,
}

const PLACES = [
  { place: 'slab', where: COPY.cursorWhereSlab },
  { place: 'note', where: COPY.cursorWhereNote },
  { place: 'block', where: COPY.cursorWhereBlock },
] as const

/**
 * Where the cursor ring grows and what it says there: the slab, note and Block
 * rows take the owner's word, the same in every language, and the others only
 * the ring. Until a word is set the input shows the site's own, and typing
 * that word back stores none, so it stays translated.
 */
export function CursorLabels({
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
  const type = (place: Place, value: string) => {
    const word = value.slice(0, limits.cursorLabelLength.max)
    setWords({ ...words, [place]: word })
    onChange({
      ...cursorLabels,
      [place]: word === SITE_WORDS[place] ? '' : word,
    })
  }
  const diameters: Record<Place, number> = {
    slab: toWideCursorDiameterPx(cursor.labelDiameterPx),
    note: cursor.labelDiameterPx,
    block: cursor.labelDiameterPx,
  }
  const rings = [
    { where: COPY.cursorWhereText, diameter: cursor.ringDiameterPx },
    { where: COPY.cursorWhereLink, diameter: cursor.linkDiameterPx },
  ]
  return (
    <VStack gap={2}>
      <Text size="sm" weight="semibold">
        {COPY.cursorWords}
      </Text>
      <CmsList label={COPY.cursorWords}>
        {PLACES.map(({ place, where }) => (
          <HStack
            as="li"
            key={place}
            align="center"
            justify="between"
            className="gap-3.5 px-3.5 py-2.25 bg-surface"
          >
            <VStack>
              <Text weight="semibold">{where}</Text>
              <Text type="supporting" color="secondary">
                {COPY.pxValue(diameters[place])}
              </Text>
            </VStack>
            <TextInput
              label={COPY.cursorLabelFor(where)}
              isLabelHidden
              containerClassName="w-29 shrink-0 [&_input]:w-full"
              value={words[place]}
              onChange={(value) => {
                type(place, value)
              }}
            />
          </HStack>
        ))}
        {rings.map(({ where, diameter }) => (
          <HStack
            as="li"
            key={where}
            align="center"
            justify="between"
            className="gap-3.5 min-h-11 px-3.5 py-2.25 bg-surface"
          >
            <Text weight="semibold">{where}</Text>
            <Text type="body" size="xsm" color="secondary">
              {COPY.cursorRingOnly(COPY.pxValue(diameter))}
            </Text>
          </HStack>
        ))}
      </CmsList>
    </VStack>
  )
}
