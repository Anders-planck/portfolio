import { Layout, LayoutContent, VStack } from '@astryxdesign/core/Layout'
import { Heading, Text } from '@astryxdesign/core/Text'
import type { ReactNode } from 'react'

import { TranslationMatrix } from './translation-matrix'
import { TRANSLATIONS_MESSAGES } from './translations-messages'
import type {
  TranslationOverview,
  TranslationTarget,
} from './translations-types'

export interface TranslationsPageProps {
  overview: TranslationOverview
  selected: TranslationTarget | null
  onSelect: (target: TranslationTarget) => void
  /** The document opened side by side, or nothing before one is chosen. */
  editor: ReactNode
  glossary: ReactNode
}

/**
 * CMS Traduzioni (mockup `cms-traduzioni`): the matrix of every document by
 * locale, the chosen document side by side, and the glossary. It renders what
 * it is given; `cms-translations-page.tsx` wires the Convex functions.
 */
export function TranslationsPage({
  overview,
  selected,
  onSelect,
  editor,
  glossary,
}: TranslationsPageProps) {
  return (
    <Layout
      content={
        <LayoutContent padding={6}>
          <VStack gap={6}>
            <VStack gap={1}>
              <Heading level={1}>{TRANSLATIONS_MESSAGES.title}</Heading>
              <Text color="secondary">{TRANSLATIONS_MESSAGES.intro}</Text>
            </VStack>
            <VStack gap={3}>
              <Heading level={2}>{TRANSLATIONS_MESSAGES.matrix.title}</Heading>
              <TranslationMatrix
                overview={overview}
                selected={selected}
                onSelect={onSelect}
              />
            </VStack>
            {selected === null ? (
              <Text color="secondary">
                {TRANSLATIONS_MESSAGES.editor.choose}
              </Text>
            ) : (
              editor
            )}
            {glossary}
          </VStack>
        </LayoutContent>
      }
    />
  )
}
