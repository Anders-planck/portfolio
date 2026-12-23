import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'

import { TRANSLATIONS_MESSAGES } from './translations-messages'
import type { TranslationLocale } from './translations-types'

const { editor: EDITOR_COPY } = TRANSLATIONS_MESSAGES

const SOURCE_LANGUAGE = 'it'

/** The language a text is written in, for screen readers and spell checking. */
function toLanguageRef(language: string) {
  return (element: HTMLElement | null) => {
    element?.setAttribute('lang', language)
  }
}

/** The Italian a translation is written from, read only. */
export function SourceText({ text }: { text: string }) {
  return (
    <VStack
      className="bg-muted rounded-lg px-3 py-2.5"
      ref={toLanguageRef(SOURCE_LANGUAGE)}
    >
      {/* A line of body text holding a small one, so the caption sits on the
          board's baseline. */}
      <Text as="p" className="leading-normal">
        <Text type="supporting" color="secondary" className="text-xs">
          {EDITOR_COPY.sourceCaption}
        </Text>
      </Text>
      <Text as="p" className="leading-normal whitespace-pre-wrap">
        {text}
      </Text>
    </VStack>
  )
}

/** The text in the locale's language; it saves when the owner leaves it. */
export function TargetText({
  locale,
  field,
  draft,
  rows,
  onType,
  onLeave,
}: {
  locale: TranslationLocale
  /** The field's name, e.g. "Titolo". */
  field: string
  draft: string
  rows: number
  onType: (text: string) => void
  onLeave: () => void
}) {
  const name = TRANSLATIONS_MESSAGES.languageNames[locale]
  return (
    <VStack className="gap-1.5">
      {/* The board's label is quieter than a field's: the area keeps its name. */}
      <Text
        type="supporting"
        weight="medium"
        color="secondary"
        className="text-sm leading-(--text-body-leading)"
        aria-hidden
      >
        {name}
      </Text>
      <TextArea
        label={`${name} · ${field}`}
        isLabelHidden
        value={draft}
        rows={rows}
        onChange={onType}
        onBlur={onLeave}
        ref={toLanguageRef(locale)}
      />
    </VStack>
  )
}
