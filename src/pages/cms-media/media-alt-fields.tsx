import { Button } from '@astryxdesign/core/Button'
import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { ReactNode } from 'react'
import { useId, useState } from 'react'

import type { MediaEntry } from '../../entities/media/media-library-query-options'
import { CMS_MEDIA_MESSAGES } from '../../shared/i18n/cms-media-messages'
import { type Locale, LOCALES } from '../../shared/i18n/locale'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { MediaAltField } from './media-alt-field'
import type { AltDrafts, AltSlot } from './use-alt-drafts'

const COPY = CMS_MEDIA_MESSAGES.panel

/** What the panel gives a place to show the AI assistant of one alt. */
export interface AltAssistantRequest {
  mediaId: MediaEntry['mediaId']
  locale: Locale
  /** The text now in the field, as typed. */
  currentText: string
  /** Puts a text in the field (the assistant has already stored it). */
  onApply: (text: string) => void
  /** What the assistant does here. */
  hint: string
}

export type RenderAssistant = (request: AltAssistantRequest) => ReactNode

export interface AltFieldsProps {
  entry: MediaEntry
  /** The server's limit (`media.listMedia` limits). */
  maxAltLength: number
  drafts: AltDrafts
  /** Absent where there is no assistant. */
  renderAssistant?: RenderAssistant | undefined
}

function Assistant({
  entry,
  locale,
  drafts,
  renderAssistant,
}: Pick<AltFieldsProps, 'entry' | 'drafts'> & {
  locale: Locale
  renderAssistant: RenderAssistant
}) {
  const slot: AltSlot = {
    mediaId: entry.mediaId,
    locale,
    savedAlt: entry.alts.find((record) => record.locale === locale)?.alt ?? '',
  }
  return renderAssistant({
    mediaId: entry.mediaId,
    locale,
    currentText: drafts.read(slot).text,
    onApply: (text) => {
      drafts.edit(slot, text)
    },
    hint: COPY.assistantHint,
  })
}

/** The four alts, Italian's assistant under it and the others' on demand. */
export function AltFields({
  entry,
  maxAltLength,
  drafts,
  renderAssistant,
}: AltFieldsProps) {
  const [areOthersOpen, setAreOthersOpen] = useState(false)
  const othersId = useId()
  const others = LOCALES.filter((locale) => locale !== 'it')
  return (
    <>
      {entry.missingAltLocales.length > 0 && (
        // In the panel's scrolling column the notice would be squeezed.
        <VStack className="shrink-0">
          <CmsNotice tone="err" isTopAligned lead={COPY.missingLead}>
            {entry.missingAltLocales.includes('it')
              ? COPY.missingItalian
              : COPY.missingOthers}
          </CmsNotice>
        </VStack>
      )}
      <Text type="supporting" color="secondary">
        {COPY.guidance}
      </Text>
      {LOCALES.map((locale) => (
        <VStack key={locale} className="gap-4.5">
          <MediaAltField
            entry={entry}
            locale={locale}
            maxAltLength={maxAltLength}
            drafts={drafts}
          />
          {locale === 'it' && renderAssistant !== undefined && (
            <Assistant {...{ entry, locale, drafts, renderAssistant }} />
          )}
        </VStack>
      ))}
      {renderAssistant !== undefined && (
        <VStack gap={3} align="start">
          <Button
            label={COPY.otherAssistants}
            aria-expanded={areOthersOpen}
            aria-controls={areOthersOpen ? othersId : undefined}
            onClick={() => {
              setAreOthersOpen(!areOthersOpen)
            }}
          />
          {areOthersOpen && (
            <VStack gap={3} id={othersId}>
              {others.map((locale) => {
                const name = COPY.assistantFor(
                  CMS_MEDIA_MESSAGES.locales[locale],
                )
                return (
                  <VStack
                    key={locale}
                    className="gap-1.5"
                    role="group"
                    aria-label={name}
                  >
                    <Text type="body" size="sm" weight="semibold">
                      {name}
                    </Text>
                    <Assistant
                      {...{ entry, locale, drafts, renderAssistant }}
                    />
                  </VStack>
                )
              })}
            </VStack>
          )}
        </VStack>
      )}
    </>
  )
}
