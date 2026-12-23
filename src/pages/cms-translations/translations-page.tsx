import { HStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { ReactNode } from 'react'

import { CmsList, CmsRow } from '../../shared/ui/cms/cms-list'
import { CmsMark } from '../../shared/ui/cms/cms-mark'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { CmsPageHeader } from '../../shared/ui/cms/cms-page-header'
import { CmsStatus } from '../../shared/ui/cms/cms-status'
import { STATE_LOOKS } from './to-translation-cell'
import { TranslationMatrix } from './translation-matrix'
import { TRANSLATIONS_MESSAGES } from './translations-messages'
import type {
  TranslationOverview,
  TranslationTarget,
} from './translations-types'

const { glossary: GLOSSARY_COPY, states: STATE_COPY } = TRANSLATIONS_MESSAGES

const LEGEND = ['reviewed', 'to-review', 'stale', 'missing'] as const

export interface TranslationsPageProps {
  overview: TranslationOverview
  selected: TranslationTarget | null
  onSelect: (target: TranslationTarget) => void
  /** Undefined while the glossary is on the way. */
  glossaryCount: number | undefined
  hasGlossaryFailed?: boolean
  isGlossaryOpen: boolean
  onOpenGlossary: () => void
  /** The panel beside the screen: a document, the glossary, or nothing. */
  panel: ReactNode
}

/**
 * CMS Traduzioni (boards `Traduzioni*`): the matrix of every document by
 * locale and the way into the glossary. It renders what it is given;
 * `cms-translations-page.tsx` wires the Convex functions.
 */
export function TranslationsPage({
  overview,
  selected,
  onSelect,
  glossaryCount,
  hasGlossaryFailed = false,
  isGlossaryOpen,
  onOpenGlossary,
  panel,
}: TranslationsPageProps) {
  return (
    <>
      <CmsPageHeader
        title={TRANSLATIONS_MESSAGES.title}
        description={TRANSLATIONS_MESSAGES.intro}
        // No action here; the board keeps their (empty) line on phones.
        actions={null}
      />
      <HStack
        as="ul"
        aria-label={TRANSLATIONS_MESSAGES.legend}
        wrap="wrap"
        className="m-0 list-none gap-x-4.5 gap-y-2 p-0"
      >
        {LEGEND.map((state) => (
          <HStack as="li" key={state}>
            <CmsStatus
              tone={STATE_LOOKS[state].tone}
              label={STATE_COPY[state]}
            />
          </HStack>
        ))}
      </HStack>
      <TranslationMatrix
        overview={overview}
        selected={selected}
        onSelect={onSelect}
      />
      {hasGlossaryFailed ? (
        <CmsNotice tone="err" lead={GLOSSARY_COPY.loadFailed} />
      ) : (
        <CmsList>
          <CmsRow
            lead={<CmsMark mark="Aa" />}
            title={GLOSSARY_COPY.title}
            description={GLOSSARY_COPY.hint}
            end={
              glossaryCount === undefined ? undefined : (
                <Text
                  type="supporting"
                  color="secondary"
                  className="text-xs leading-(--text-body-leading)"
                >
                  {GLOSSARY_COPY.count(glossaryCount)}
                </Text>
              )
            }
            isSelected={isGlossaryOpen}
            onClick={onOpenGlossary}
          />
        </CmsList>
      )}
      {panel}
    </>
  )
}
