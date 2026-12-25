import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { useId, useState } from 'react'

import type {
  AppearanceLimits,
  MotionFields,
} from '../../entities/appearance/appearance-draft'
import { toWideCursorDiameterPx } from '../../entities/appearance/to-wide-cursor-diameter-px'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_MOTION_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { DEFAULT_LOCALE } from '../../shared/i18n/locale'
import { toMessagesFromLocale } from '../../shared/i18n/to-messages-from-locale'
import { CmsList } from '../../shared/ui/cms/cms-list'
import { FieldError } from '../../shared/ui/field-error'

const COPY = CMS_MOTION_MESSAGES
const SITE = toMessagesFromLocale(DEFAULT_LOCALE)

type Place = keyof MotionFields['cursorLabels']

/** The words past the limit, held back by place until they are shortened. */
export type HeldLabels = Partial<Record<Place, string | undefined>>

/** The held words and what holds or releases one. */
export interface LabelHold {
  held: HeldLabels
  onHeldChange: (place: Place, word: string | null) => void
}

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

/** A place that says a word: past the limit, its error on a line of its own. */
function LabelRow({
  where,
  diameterPx,
  word,
  error,
  onType,
}: {
  where: string
  diameterPx: number
  word: string
  error: string | null
  onType: (word: string) => void
}) {
  const errorId = useId()
  return (
    <HStack
      as="li"
      align="center"
      justify="between"
      wrap="wrap"
      className="gap-3.5 px-3.5 py-2.25 bg-surface"
    >
      {/* Wrapping only puts the error on its own line: the input stays. */}
      <VStack className="flex-1 min-w-0">
        <Text weight="semibold">{where}</Text>
        <Text type="supporting" color="secondary">
          {COPY.pxValue(diameterPx)}
        </Text>
      </VStack>
      <TextInput
        label={COPY.cursorLabelFor(where)}
        isLabelHidden
        containerClassName="w-29 shrink-0 [&_input]:w-full"
        value={word}
        {...(error !== null && {
          status: { type: 'error' },
          'aria-describedby': errorId,
        })}
        onChange={onType}
      />
      {/* Across the row, under it (AnimazioniLimite). */}
      {error !== null && (
        <VStack className="basis-full">
          <FieldError id={errorId}>{error}</FieldError>
        </VStack>
      )}
    </HStack>
  )
}

/**
 * Where the cursor ring grows and what it says there: the slab, note and Block
 * rows take the owner's word, the same in every language, and the others only
 * the ring. Until a word is set the input shows the site's own, and typing
 * that word back stores none, so it stays translated. A word past the limit
 * stays whole, marked and unsaved (AnimazioniLimite), until it is shortened.
 */
export function CursorLabels({
  motion,
  limits,
  labelHold,
  onChange,
}: {
  motion: MotionFields
  limits: AppearanceLimits
  labelHold: LabelHold
  onChange: (labels: MotionFields['cursorLabels']) => void
}) {
  const { cursor, cursorLabels } = motion
  // What the inputs show: an emptied one stays empty while it is retyped.
  const [words, setWords] = useState(() => ({
    slab: cursorLabels.slab || SITE_WORDS.slab,
    note: cursorLabels.note || SITE_WORDS.note,
    block: cursorLabels.block || SITE_WORDS.block,
  }))
  const { held, onHeldChange } = labelHold
  const maxLength = limits.cursorLabelLength.max
  const type = (place: Place, word: string) => {
    if (word.length > maxLength) {
      onHeldChange(place, word)
      return
    }
    if (held[place] !== undefined) {
      onHeldChange(place, null)
    }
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
          <LabelRow
            key={place}
            where={where}
            diameterPx={diameters[place]}
            word={held[place] ?? words[place]}
            error={
              held[place] === undefined
                ? null
                : CMS_MESSAGES.field.overLimit(held[place].length, maxLength)
            }
            onType={(word) => {
              type(place, word)
            }}
          />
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
