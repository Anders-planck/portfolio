import { Button } from '@astryxdesign/core/Button'
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog'
import { Layout, LayoutContent, VStack } from '@astryxdesign/core/Layout'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import { type ReactNode, useState } from 'react'

import type {
  AltSaveOutcome,
  MediaEntry,
} from '../../entities/media/media-library-query-options'
import { useBackendRefusal } from '../../shared/convex/use-backend-refusal'
import { CMS_MEDIA_MESSAGES } from '../../shared/i18n/cms-media-messages'
import { type Locale, LOCALES } from '../../shared/i18n/locale'

const ALT_COPY = CMS_MEDIA_MESSAGES.alt

/** What the dialog gives a place beside one alt field to show the AI assistant. */
export interface AltAssistantRequest {
  mediaId: MediaEntry['mediaId']
  locale: Locale
  /** The text now in the field, as typed. */
  currentText: string
  /** Puts a text in the field (the assistant has already stored it). */
  onApply: (text: string) => void
}

export interface MediaAltDialogProps {
  /** The AI assistant of a field, shown under it; absent where there is none. */
  renderAssistant?: (request: AltAssistantRequest) => ReactNode
  /** The image being described; null keeps the dialog closed. */
  entry: MediaEntry | null
  /** The server's limit (`media.listMedia` limits). */
  maxAltLength: number
  onSaveAlt: (edit: { locale: Locale; alt: string }) => Promise<AltSaveOutcome>
  onClose: () => void
}

/**
 * The alt text of one image, one field per locale. Each field saves when it
 * loses focus (resolution 14: no save button) and says whether it did.
 * Closing goes through `onClose` only (Escape and the header's close button);
 * the dialog stays mounted, so closing returns focus to what opened it.
 */
export function MediaAltDialog({
  entry,
  maxAltLength,
  onSaveAlt,
  onClose,
  renderAssistant,
}: MediaAltDialogProps) {
  return (
    <Dialog
      isOpen={entry !== null}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          onClose()
        }
      }}
      purpose="form"
    >
      {entry !== null && (
        <Layout
          header={
            <DialogHeader
              title={ALT_COPY.title(entry.fileName)}
              onOpenChange={onClose}
            />
          }
          content={
            <LayoutContent>
              <VStack gap={4}>
                <Text color="secondary">{ALT_COPY.description}</Text>
                {LOCALES.map((locale) => (
                  <AltField
                    // Keyed by image too: another image opens on its own text.
                    key={`${entry.mediaId}-${locale}`}
                    mediaId={entry.mediaId}
                    locale={locale}
                    maxAltLength={maxAltLength}
                    saved={entry.alts.find(
                      (record) => record.locale === locale,
                    )}
                    onSaveAlt={onSaveAlt}
                    renderAssistant={renderAssistant}
                  />
                ))}
              </VStack>
            </LayoutContent>
          }
        />
      )}
    </Dialog>
  )
}

type SaveState =
  'unchanged' | 'saved' | 'refused-empty' | 'refused-reserved-term' | 'failed'

/** The field's status line for each save state (none before the first save). */
const SAVE_STATUS_PROPS = {
  unchanged: {},
  saved: { status: { type: 'success', message: ALT_COPY.saved } },
  'refused-empty': {
    status: { type: 'error', message: ALT_COPY.emptyRefused },
  },
  'refused-reserved-term': {
    status: { type: 'error', message: ALT_COPY.reservedTermRefused },
  },
  failed: { status: { type: 'error', message: ALT_COPY.saveFailed } },
} as const satisfies Record<SaveState, object>

function toSaveStateFromOutcome(outcome: AltSaveOutcome): SaveState {
  if (outcome.kind === 'saved') {
    return 'saved'
  }
  return outcome.reason === 'empty' ? 'refused-empty' : 'refused-reserved-term'
}

function AltField({
  mediaId,
  locale,
  maxAltLength,
  saved,
  onSaveAlt,
  renderAssistant,
}: {
  mediaId: MediaEntry['mediaId']
  locale: Locale
  maxAltLength: number
  saved: MediaEntry['alts'][number] | undefined
  onSaveAlt: MediaAltDialogProps['onSaveAlt']
  renderAssistant: MediaAltDialogProps['renderAssistant']
}) {
  const savedAlt = saved?.alt ?? ''
  const [alt, setAlt] = useState(savedAlt)
  // An alt written elsewhere (an accepted proposal, taken back) replaces it.
  const [seenAlt, setSeenAlt] = useState(savedAlt)
  if (savedAlt !== seenAlt) {
    setSeenAlt(savedAlt)
    setAlt(savedAlt)
  }
  const [saveState, setSaveState] = useState<SaveState>('unchanged')
  const takeRefusal = useBackendRefusal()

  const save = async (text: string) => {
    try {
      const outcome = await onSaveAlt({ locale, alt: text })
      setSaveState(toSaveStateFromOutcome(outcome))
    } catch (error) {
      // Only a lost save is shown here; a backend refusal goes to the route.
      if (!takeRefusal(error)) {
        setSaveState('failed')
      }
    }
  }

  return (
    <VStack gap={2}>
      <TextArea
        label={ALT_COPY.fieldLabel(CMS_MEDIA_MESSAGES.locales[locale])}
        value={alt}
        maxLength={maxAltLength}
        onChange={setAlt}
        onBlur={() => {
          if (alt.trim() !== savedAlt) {
            void save(alt)
          }
        }}
        {...SAVE_STATUS_PROPS[saveState]}
      />
      {saved?.reviewState === 'to-review' && (
        <Button
          size="sm"
          label={ALT_COPY.markReviewed(CMS_MEDIA_MESSAGES.locales[locale])}
          clickAction={() => save(savedAlt)}
        />
      )}
      {renderAssistant?.({
        mediaId,
        locale,
        currentText: alt,
        onApply: setAlt,
      })}
    </VStack>
  )
}
