import { Button } from '@astryxdesign/core/Button'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TopNav, TopNavHeading, TopNavItem } from '@astryxdesign/core/TopNav'
import { useQuery } from '@tanstack/react-query'
import { useLocation } from '@tanstack/react-router'

import { publishedCvQueryOptions } from '../../entities/media/published-cv-query-options'
import { useSiteSettings } from '../../entities/site-settings/use-site-settings'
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
import { PhoneHeader } from './phone-header'
import { isInSection, toSectionLabel, toVisibleSections } from './site-sections'

/**
 * The one header of every page (resolution 1): wordmark to Home, the
 * sections with `aria-current` on the one on screen, the language menu and
 * the CV button, which opens the published CV (none until one is published,
 * or while it cannot be read). Under 1024px CSS shows the mobile boards'
 * header instead (`PhoneHeader`), with the sections and the CV in its menu.
 */
export function SiteHeader() {
  const locale = useLocale()
  const { site, navigation } = useMessages()
  const unprefixedPathname = useLocation({
    select: (location) => toUnprefixedPathname(location.pathname),
  })
  // On Home the first section is the emphasised item, without claiming to be
  // the page (resolution 1).
  const isHome = unprefixedPathname === '/'
  const cvButtonRef = useMagnetic<HTMLButtonElement>({
    shouldStayInItsGap: true,
  })
  const { data: cv } = useQuery(publishedCvQueryOptions())
  const { menu, labels, isCvButtonVisible } = useSiteSettings()

  const sections = toVisibleSections(menu).map((section) => ({
    href: toPathnameInLocale(section.path, locale),
    label: toSectionLabel(section, labels, navigation),
    isCurrent: isInSection(unprefixedPathname, section.path),
  }))
  const cvLink =
    !isCvButtonVisible || cv === undefined || cv === null
      ? null
      : { href: cv.url, label: labels.cv.trim() || navigation.cv }

  const topNav = (
    <TopNav
      className="px-frame"
      label={navigation.label}
      heading={
        <TopNavHeading
          heading={site.wordmark}
          headingHref={toPathnameInLocale('/', locale)}
        />
      }
      centerContent={sections.map((section, sectionIndex) => (
        <TopNavItem
          key={section.href}
          label={section.label}
          href={section.href}
          isSelected={section.isCurrent}
        >
          {isHome && sectionIndex === 0 ? (
            <Text type="inherit" weight="semibold" color="primary">
              {section.label}
            </Text>
          ) : undefined}
        </TopNavItem>
      ))}
      endContent={
        <Stack direction="horizontal" gap={6} align="center">
          <Stack direction="horizontal" gap={2} align="center">
            <LanguageMenu />
            {cvLink === null ? null : (
              <Button
                ref={cvButtonRef}
                label={cvLink.label}
                href={cvLink.href}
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

  return (
    <>
      <Stack className="hidden w-full lg:flex">{topNav}</Stack>
      <PhoneHeader sections={sections} cvLink={cvLink} />
    </>
  )
}
