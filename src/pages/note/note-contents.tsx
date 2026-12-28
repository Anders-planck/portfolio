import { Link, LinkProvider, useLinkComponent } from '@astryxdesign/core/Link'
import { Outline } from '@astryxdesign/core/Outline'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { type ComponentProps, createElement, useMemo } from 'react'

import type { NotePage } from '../../entities/note/note-query-options'
import { useMotionSettings } from '../../features/motion/use-motion-settings'
import { type Locale, toPathnameInLocale } from '../../shared/i18n/locale'
import { useLocale } from '../../shared/i18n/use-locale'
import { NOTE_PAGE_COPY } from './note-page-copy'
import { useActiveEntry } from './use-active-entry'

/** Before the way back to the list (mockup Nota). */
const BACK_ARROW = '← '

/** The column beside a note: the way back, and its Outline. */
export function NoteContents({
  outline,
  lang,
}: {
  outline: NotePage['translations'][number]['outline']
  /** The language of the entries, when the page has another (P-D10). */
  lang?: Locale
}) {
  const locale = useLocale()
  const notePageCopy = NOTE_PAGE_COPY[locale]
  const { knobs } = useMotionSettings()
  const followedId = useActiveEntry(outline.map((entry) => entry.id))
  // Controlled, and none active, when the CMS turns the follow off.
  const activeId = knobs.isTocFollowingOn ? followedId : ''
  // Outline puts no `lang` on its entries, so the link it renders does; its
  // label stays in the page's language.
  const SiteLink = useLinkComponent()
  const EntryLink = useMemo(
    () =>
      function EntryLink(props: ComponentProps<'a'>) {
        return createElement(SiteLink, {
          ...props,
          ...(lang === undefined ? {} : { lang }),
        })
      },
    [SiteLink, lang],
  )

  return (
    <Stack gap={1} className="lg:sticky lg:top-header lg:self-start">
      <Link
        href={toPathnameInLocale('/note', locale)}
        color="secondary"
        size="sm"
        display="block"
        label={notePageCopy.backToNotes}
        hasUnderline
        className="mb-4 hover:text-secondary max-lg:mb-2 max-lg:inline-flex max-lg:min-h-11 max-lg:items-center max-lg:self-start"
      >
        {`${BACK_ARROW}${notePageCopy.backToNotes}`}
      </Link>
      {/* The mobile board has no contents list: only the way back. */}
      {outline.length > 0 && (
        <Stack gap={1} className="max-lg:hidden">
          <Text size="sm" weight="bold" className="mb-1">
            {notePageCopy.outlineLabel}
          </Text>
          <LinkProvider component={EntryLink}>
            <Outline
              className="note-outline"
              label={notePageCopy.outlineLabel}
              items={outline}
              density="compact"
              {...(activeId === undefined ? {} : { activeId })}
            />
          </LinkProvider>
        </Stack>
      )}
    </Stack>
  )
}
