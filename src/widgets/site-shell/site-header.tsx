import { Button } from '@astryxdesign/core/Button'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TopNav, TopNavHeading, TopNavItem } from '@astryxdesign/core/TopNav'
import { useQuery } from '@tanstack/react-query'
import { useLocation } from '@tanstack/react-router'

import { publishedCvQueryOptions } from '../../entities/media/published-cv-query-options'
import { useMagnetic } from '../../features/motion/use-magnetic'
import {
  toPathnameInLocale,
  toUnprefixedPathname,
} from '../../shared/i18n/locale'
import { useLocale } from '../../shared/i18n/use-locale'
import { useMessages } from '../../shared/i18n/use-messages'
import { HEADER_CHIP_CLASSES } from './header-chip'
import { HeaderProgress } from './header-progress'
import { LanguageMenu } from './language-menu'
import { isInSection, SITE_SECTIONS } from './site-sections'

/**
 * The one header of every page (resolution 1): wordmark to Home, the
 * sections with `aria-current` on the one on screen, the language menu and
 * the CV button, which opens the published CV (none until one is published,
 * or while it cannot be read). Under 1024px the sections move into the menu
 * drawer.
 */
export function SiteHeader() {
  const locale = useLocale()
  const { site, navigation } = useMessages()
  const unprefixedPathname = useLocation({
    select: (location) => toUnprefixedPathname(location.pathname),
  })
  // On a page that is none of the sections (Home) the first one is still
  // the emphasised item, without claiming to be the page (resolution 1).
  const isOnSection = SITE_SECTIONS.some((section) =>
    isInSection(unprefixedPathname, section.path),
  )
  const cvButtonRef = useMagnetic<HTMLButtonElement>()
  const { data: cv } = useQuery(publishedCvQueryOptions())

  return (
    <TopNav
      label={navigation.label}
      heading={
        <TopNavHeading
          heading={site.wordmark}
          headingHref={toPathnameInLocale('/', locale)}
        />
      }
      centerContent={SITE_SECTIONS.map((section, sectionIndex) => (
        <TopNavItem
          key={section.path}
          label={navigation[section.labelKey]}
          href={toPathnameInLocale(section.path, locale)}
          isSelected={isInSection(unprefixedPathname, section.path)}
        >
          {!isOnSection && sectionIndex === 0 ? (
            <Text type="inherit" weight="semibold" color="primary">
              {navigation[section.labelKey]}
            </Text>
          ) : undefined}
        </TopNavItem>
      ))}
      endContent={
        <Stack direction="horizontal" gap={6} align="center">
          <Stack direction="horizontal" gap={2} align="center">
            <LanguageMenu />
            {cv === undefined || cv === null ? null : (
              <Button
                ref={cvButtonRef}
                label={navigation.cv}
                href={cv.url}
                variant="secondary"
                className={`${HEADER_CHIP_CLASSES} transition-transform duration-(--duration-medium) ease-(--ease-move)`}
              />
            )}
          </Stack>
          <HeaderProgress />
        </Stack>
      }
    />
  )
}
